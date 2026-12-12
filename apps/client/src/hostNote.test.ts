import type { RoomConnection, RoomConnectionState, RoomSnapshot, Timers } from '@partydita/core';
import type { RoomPlayer, RoomRef, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { followHost, hostOf, hostOnArrival, HOST_NOTE_MS } from './hostNote';
import type { RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const MAR = 'p-9e04b7d1';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

const BOT = 'p-b07';

const player = (id: string, name: string, platform = 'web'): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform,
	avatar: null,
	character: null,
	level: 1,
});

/** Luna's room, with Sol and Mar, hosted by `host`. */
function room(host: string | null, extra: Partial<RoomSnapshot> = {}): RoomSnapshot {
	const view: RoomView = {
		id: ROOM.roomId,
		code: ROOM.code,
		seq: 1,
		step: 0,
		hostId: host,
		players: [player(SOL, 'Sol'), player(LUNA, 'Luna'), player(MAR, 'Mar')],
		contentLocale: 'en',
		selectedGame: null,
		game: null,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: {
			top: [],
			last: null,
			invite: null,
			first: false,
			count: 0,
			hands: [],
			seats: 0,
			hostPicks: false,
		},
	};
	return { you: LUNA, seq: 1, view, private: null, online: [LUNA, SOL, MAR], ...extra };
}

const inRoom = (host: string | null, extra?: Partial<RoomSnapshot>): RoomConnectionState => ({
	phase: 'in',
	room: room(host, extra),
});

/** A stay whose connection tells what the test sets, as a real one does on every change. */
function fakeStay() {
	let state: RoomConnectionState = { phase: 'connecting' };
	const runs = new Set<(state: RoomConnectionState) => void>();
	const connection = {
		subscribe(run: (state: RoomConnectionState) => void) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
	} as unknown as RoomConnection;
	return {
		connection,
		set(next: RoomConnectionState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

/** The player's way into rooms, which the test moves from one stay to the next. */
function fakeRooms() {
	let state: RoomsState = { kind: 'finding', way: 'mine' };
	const runs = new Set<(state: RoomsState) => void>();
	const tell = (next: RoomsState) => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	return {
		subscribe(run: (state: RoomsState) => void) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		enter: (connection: RoomConnection) =>
			tell({ kind: 'room', room: ROOM, way: 'code', connection }),
		leave: () => tell({ kind: 'finding', way: 'mine' }),
	};
}

/** Timers that run only when the test moves the time on. */
function fakeClock() {
	let now = 0;
	let last = 0;
	const due = new Map<number, { readonly at: number; readonly run: () => void }>();
	const timers: Timers = {
		setTimeout(run, ms) {
			due.set(++last, { at: now + ms, run });
			return last;
		},
		clearTimeout(id) {
			due.delete(id);
		},
	};
	return {
		timers,
		advance(ms: number) {
			now += ms;
			for (const [id, timer] of [...due].sort(([, a], [, b]) => a.at - b.at)) {
				if (timer.at > now) continue;
				due.delete(id);
				timer.run();
			}
		},
	};
}

/**
 * A notice following one stay, which the test drives, as the player comes into the room with Sol
 * hosting it, or as `extra` has it.
 */
function inAStay(extra?: Partial<RoomSnapshot>) {
	const rooms = fakeRooms();
	const clock = fakeClock();
	const notice = followHost({ rooms, timers: clock.timers });
	const stay = fakeStay();
	rooms.enter(stay.connection);
	stay.set(inRoom(SOL, extra));
	return { rooms, clock, notice, stay };
}

/** The same, once the line that told the player who hosts it as they came in has gone. */
function settled() {
	const stayed = inAStay();
	stayed.clock.advance(HOST_NOTE_MS);
	return stayed;
}

/** Luna's room as `room` has it, with the players `players` instead. */
const withPlayers = (snapshot: RoomSnapshot, players: readonly RoomPlayer[]): RoomSnapshot => ({
	...snapshot,
	view: { ...snapshot.view, players },
});

describe('who the player is told hosts a room as they come into it', () => {
	it('names the host, or tells the player they host it', () => {
		expect(hostOnArrival(room(SOL))).toEqual({ you: false, name: 'Sol' });
		expect(hostOnArrival(room(LUNA))).toEqual({ you: true });
	});

	it('tells nothing in a public room, which will have no host', () => {
		const open = room(SOL);
		expect(hostOnArrival({ ...open, view: { ...open.view, public: true } })).toBeUndefined();
	});

	it('tells nothing alone, with bots alone, nor with those away alone', () => {
		const alone = withPlayers(room(LUNA), [player(LUNA, 'Luna')]);
		expect(hostOnArrival(alone)).toBeUndefined();
		const bots = withPlayers(room(LUNA), [player(LUNA, 'Luna'), player(BOT, 'Pixel', 'bot')]);
		expect(hostOnArrival(bots)).toBeUndefined();
		expect(hostOnArrival(room(LUNA, { online: [LUNA] }))).toBeUndefined();
	});

	it('tells it with someone in the room’s audience alone', () => {
		const alone = withPlayers(room(LUNA), [player(LUNA, 'Luna')]);
		const watched = { ...alone.view, audience: { ...alone.view.audience, count: 1 } };
		expect(hostOnArrival({ ...alone, view: watched })).toEqual({ you: true });
	});

	it('tells nothing where nobody hosts it, or the room doesn’t name its host', () => {
		expect(hostOnArrival(room(null))).toBeUndefined();
		expect(hostOf(room('p-gone'))).toBeUndefined();
	});
});

describe('the notice of who hosts the room, as the player comes in', () => {
	it('tells the player who hosts it, by the name the room gives them', () => {
		const { notice } = inAStay();
		expect(notice.state).toEqual({ you: false, name: 'Sol', changed: false });
	});

	it('tells the player they host it, where they do', () => {
		const rooms = fakeRooms();
		const notice = followHost({ rooms, timers: fakeClock().timers });
		const stay = fakeStay();
		rooms.enter(stay.connection);
		stay.set(inRoom(LUNA));
		expect(notice.state).toEqual({ you: true, changed: false });
	});

	it('goes by itself after a few seconds', () => {
		const { clock, notice } = inAStay();
		clock.advance(HOST_NOTE_MS - 1);
		expect(notice.state).toEqual({ you: false, name: 'Sol', changed: false });
		clock.advance(1);
		expect(notice.state).toBeNull();
	});

	it('says nothing alone in the room, nor in a public room', () => {
		expect(inAStay({ online: [LUNA] }).notice.state).toBeNull();
		const open = room(SOL);
		const stayed = inAStay();
		stayed.stay.set({ phase: 'out', exit: { why: 'gone' } });
		stayed.stay.set({ phase: 'in', room: { ...open, view: { ...open.view, public: true } } });
		expect(stayed.notice.state).toBeNull();
	});

	it('tells the room’s audience too, who never host it', () => {
		const { notice } = inAStay({ you: 'p-audience', audience: { points: 0 } });
		expect(notice.state).toEqual({ you: false, name: 'Sol', changed: false });
	});

	it('says nothing again as the room comes back from a reconnection, nor as others come in', () => {
		const { clock, notice, stay } = inAStay({ online: [LUNA] });
		stay.set({ phase: 'reconnecting', room: room(SOL) });
		stay.set(inRoom(SOL));
		expect(notice.state).toBeNull();
		clock.advance(HOST_NOTE_MS);
		stay.set(inRoom(SOL, { online: [LUNA, MAR] }));
		expect(notice.state).toBeNull();
	});

	it('tells it again as the player comes back after a stay that ended, or through the door', () => {
		const { clock, notice, stay } = settled();
		stay.set({ phase: 'out', exit: { why: 'gone' } });
		stay.set({ phase: 'connecting' });
		stay.set(inRoom(MAR));
		expect(notice.state).toEqual({ you: false, name: 'Mar', changed: false });

		clock.advance(HOST_NOTE_MS);
		stay.set({ phase: 'door', streamers: ['Sol'] });
		stay.set(inRoom(LUNA));
		expect(notice.state).toEqual({ you: true, changed: false });
	});

	it('gives its place to a change while it shows, never shown both at once', () => {
		const { clock, notice, stay } = inAStay();
		const told: unknown[] = [];
		notice.subscribe((now) => told.push(now));
		clock.advance(HOST_NOTE_MS - 1);
		stay.set(inRoom(MAR));
		expect(notice.state).toEqual({ you: false, name: 'Mar', changed: true });
		clock.advance(HOST_NOTE_MS - 1);
		expect(notice.state).toEqual({ you: false, name: 'Mar', changed: true });
		clock.advance(1);
		expect(told).toEqual([
			{ you: false, name: 'Sol', changed: false },
			{ you: false, name: 'Mar', changed: true },
			null,
		]);
	});
});

describe('the notice that the room has a new host', () => {
	it('tells the new host that they host it now', () => {
		const { notice, stay } = settled();
		stay.set(inRoom(LUNA));
		expect(notice.state).toEqual({ you: true, changed: true });
	});

	it('tells everyone else who hosts it now, by the name the room gives them', () => {
		const { notice, stay } = settled();
		stay.set(inRoom(MAR));
		expect(notice.state).toEqual({ you: false, name: 'Mar', changed: true });
	});

	it('tells the room’s audience too, who never host it', () => {
		const audience = { you: 'p-audience', audience: { points: 0 } };
		const { clock, notice, stay } = inAStay(audience);
		clock.advance(HOST_NOTE_MS);
		stay.set(inRoom(LUNA, audience));
		expect(notice.state).toEqual({ you: false, name: 'Luna', changed: true });
	});

	it('says nothing while the host stays the same', () => {
		const { notice, stay } = settled();
		stay.set(inRoom(SOL, { online: [SOL] }));
		expect(notice.state).toBeNull();
	});

	it('goes by itself after a few seconds', () => {
		const { clock, notice, stay } = settled();
		stay.set(inRoom(MAR));
		clock.advance(HOST_NOTE_MS - 1);
		expect(notice.state).toEqual({ you: false, name: 'Mar', changed: true });
		clock.advance(1);
		expect(notice.state).toBeNull();
	});

	it('shows the next change in its place, for as long again', () => {
		const { clock, notice, stay } = settled();
		stay.set(inRoom(MAR));
		clock.advance(HOST_NOTE_MS - 1);
		stay.set(inRoom(LUNA));
		expect(notice.state).toEqual({ you: true, changed: true });
		clock.advance(HOST_NOTE_MS - 1);
		expect(notice.state).toEqual({ you: true, changed: true });
		clock.advance(1);
		expect(notice.state).toBeNull();
	});

	it('tells, as the room comes back, a change made while it reconnected', () => {
		const { notice, stay } = settled();
		stay.set({ phase: 'reconnecting', room: room(SOL) });
		expect(notice.state).toBeNull();
		stay.set(inRoom(MAR));
		expect(notice.state).toEqual({ you: false, name: 'Mar', changed: true });
	});

	it('never tells the host the room shows as the player comes in as a change', () => {
		const { clock, notice, stay } = settled();
		stay.set({ phase: 'out', exit: { why: 'gone' } });
		stay.set({ phase: 'connecting' });
		stay.set(inRoom(MAR, { online: [LUNA] }));
		expect(notice.state).toBeNull();

		stay.set({ phase: 'door', streamers: ['Sol'] });
		stay.set(inRoom(LUNA));
		expect(notice.state).toEqual({ you: true, changed: false });
		clock.advance(HOST_NOTE_MS);
		expect(notice.state).toBeNull();
	});

	it('says nothing as a room that was empty gets a host', () => {
		const { notice, stay } = settled();
		stay.set(inRoom(null));
		stay.set(inRoom(MAR));
		expect(notice.state).toBeNull();
	});

	it('goes as the stay ends, and the next stay starts afresh', () => {
		const { rooms, clock, notice, stay } = settled();
		stay.set(inRoom(MAR));
		stay.set({ phase: 'out', exit: { why: 'left' } });
		expect(notice.state).toBeNull();

		stay.set(inRoom(LUNA));
		rooms.leave();
		expect(notice.state).toBeNull();

		const next = fakeStay();
		rooms.enter(next.connection);
		next.set(inRoom(MAR));
		expect(notice.state).toEqual({ you: false, name: 'Mar', changed: false });
		clock.advance(HOST_NOTE_MS);
		next.set(inRoom(SOL));
		expect(notice.state).toEqual({ you: false, name: 'Sol', changed: true });
	});

	it('tells each change once, to each subscriber', () => {
		const { notice, stay } = settled();
		const told: unknown[] = [];
		notice.subscribe((now) => told.push(now));
		stay.set(inRoom(MAR));
		stay.set(inRoom(MAR, { online: [MAR] }));
		expect(told).toEqual([null, { you: false, name: 'Mar', changed: true }]);
	});
});
