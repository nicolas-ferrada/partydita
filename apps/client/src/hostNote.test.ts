import type { RoomConnection, RoomConnectionState, RoomSnapshot, Timers } from '@partydita/core';
import type { RoomPlayer, RoomRef, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { followHostChanges, HOST_NOTE_MS } from './hostNote';
import type { RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const MAR = 'p-9e04b7d1';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

const player = (id: string, name: string): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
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

/** A notice following one stay, which the test drives, in the room with Sol hosting it. */
function inAStay() {
	const rooms = fakeRooms();
	const clock = fakeClock();
	const notice = followHostChanges({ rooms, timers: clock.timers });
	const stay = fakeStay();
	rooms.enter(stay.connection);
	stay.set(inRoom(SOL));
	return { rooms, clock, notice, stay };
}

describe('the notice that the room has a new host', () => {
	it('says nothing as the player comes into a room, whoever hosts it', () => {
		const { notice } = inAStay();
		expect(notice.state).toBeNull();
	});

	it('tells the new host that they host it now', () => {
		const { notice, stay } = inAStay();
		stay.set(inRoom(LUNA));
		expect(notice.state).toEqual({ you: true });
	});

	it('tells everyone else who hosts it now, by the name the room gives them', () => {
		const { notice, stay } = inAStay();
		stay.set(inRoom(MAR));
		expect(notice.state).toEqual({ you: false, name: 'Mar' });
	});

	it('tells the room’s audience too, who never host it', () => {
		const { notice, stay } = inAStay();
		const audience = { you: 'p-audience', audience: { points: 0 } };
		stay.set(inRoom(SOL, audience));
		stay.set(inRoom(LUNA, audience));
		expect(notice.state).toEqual({ you: false, name: 'Luna' });
	});

	it('says nothing while the host stays the same', () => {
		const { notice, stay } = inAStay();
		stay.set(inRoom(SOL, { online: [SOL] }));
		expect(notice.state).toBeNull();
	});

	it('goes by itself after a few seconds', () => {
		const { clock, notice, stay } = inAStay();
		stay.set(inRoom(MAR));
		clock.advance(HOST_NOTE_MS - 1);
		expect(notice.state).toEqual({ you: false, name: 'Mar' });
		clock.advance(1);
		expect(notice.state).toBeNull();
	});

	it('shows the next change in its place, for as long again', () => {
		const { clock, notice, stay } = inAStay();
		stay.set(inRoom(MAR));
		clock.advance(HOST_NOTE_MS - 1);
		stay.set(inRoom(LUNA));
		expect(notice.state).toEqual({ you: true });
		clock.advance(HOST_NOTE_MS - 1);
		expect(notice.state).toEqual({ you: true });
		clock.advance(1);
		expect(notice.state).toBeNull();
	});

	it('tells, as the room comes back, a change made while it reconnected', () => {
		const { notice, stay } = inAStay();
		stay.set({ phase: 'reconnecting', room: room(SOL) });
		expect(notice.state).toBeNull();
		stay.set(inRoom(MAR));
		expect(notice.state).toEqual({ you: false, name: 'Mar' });
	});

	it('says nothing as the player comes back after a stay that ended, nor through the door', () => {
		const { notice, stay } = inAStay();
		stay.set({ phase: 'out', exit: { why: 'gone' } });
		stay.set({ phase: 'connecting' });
		stay.set(inRoom(MAR));
		expect(notice.state).toBeNull();

		stay.set({ phase: 'door', streamers: ['Sol'] });
		stay.set(inRoom(LUNA));
		expect(notice.state).toBeNull();
	});

	it('says nothing as a room that was empty gets a host', () => {
		const { notice, stay } = inAStay();
		stay.set(inRoom(null));
		stay.set(inRoom(MAR));
		expect(notice.state).toBeNull();
	});

	it('goes as the stay ends, and the next stay starts afresh', () => {
		const { rooms, notice, stay } = inAStay();
		stay.set(inRoom(MAR));
		stay.set({ phase: 'out', exit: { why: 'left' } });
		expect(notice.state).toBeNull();

		stay.set(inRoom(LUNA));
		rooms.leave();
		expect(notice.state).toBeNull();

		const next = fakeStay();
		rooms.enter(next.connection);
		next.set(inRoom(MAR));
		expect(notice.state).toBeNull();
		next.set(inRoom(SOL));
		expect(notice.state).toEqual({ you: false, name: 'Sol' });
	});

	it('tells each change once, to each subscriber', () => {
		const { notice, stay } = inAStay();
		const told: unknown[] = [];
		notice.subscribe((now) => told.push(now));
		stay.set(inRoom(MAR));
		stay.set(inRoom(MAR, { online: [MAR] }));
		expect(told).toEqual([null, { you: false, name: 'Mar' }]);
	});
});
