import type { RoomConnection, RoomConnectionState, RoomSnapshot, Timers } from '@partydita/core';
import type {
	GameState,
	RoomAudience,
	RoomEvent,
	RoomPlayer,
	RoomRef,
	RoomView,
	ServerMessage,
	StateMessage,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { followLiveEnd, LIVE_END_NOTE_MS, liveEndIn, type LiveEnd } from './liveEnd';
import type { RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const MAR = 'p-9e04b7d1';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

const player = (id: string, name: string, live: boolean): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
	...(live ? { live: true } : {}),
});

const RUNNING: GameState = { id: 'quiz', phase: 'question', deadline: null, view: {} };

/**
 * Sol's room as Mar sees it from its audience, unless `member`: Sol streams while `live`, with the
 * door option `first` on, and a game runs where `game` says so.
 */
function room({
	live = true,
	first = live,
	game = null as GameState | null,
	member = false,
}: { live?: boolean; first?: boolean; game?: GameState | null; member?: boolean } = {}) {
	const audience: RoomAudience = {
		top: [],
		last: null,
		invite: null,
		first,
		count: 2,
		hands: [],
		seats: 4,
		hostPicks: live || first,
		closesWithStream: live && first,
	};
	const view: RoomView = {
		id: ROOM.roomId,
		code: ROOM.code,
		seq: 1,
		step: 0,
		hostId: SOL,
		players: [player(SOL, 'Sol', live), player(LUNA, 'Luna', false)],
		contentLocale: 'en',
		selectedGame: null,
		game,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience,
	};
	const snapshot: RoomSnapshot = { you: MAR, seq: 1, view, private: null, online: [SOL, LUNA] };
	return member ? snapshot : { ...snapshot, audience: { points: 3 } };
}

const state = (after: RoomSnapshot, events: readonly RoomEvent[] = []): StateMessage => ({
	t: 'state',
	seq: after.seq + 1,
	cid: null,
	by: null,
	events,
	view: after.view,
});

const seated = (id: string, reason?: string): RoomEvent => ({
	type: 'audience_seated',
	data: reason === undefined ? { id } : { id, reason },
});

describe('what the stream’s end tells the player', () => {
	it('tells the one the room seats as its stream ends', () => {
		const before = room();
		const after = room({ live: false, member: true });
		const message = state(after, [seated(LUNA, 'live_ended'), seated(MAR, 'live_ended')]);
		expect(liveEndIn(message, before, after, false)).toBe('seated');
	});

	it('tells nobody else it seats, nor one seated by their own doing or an invitation', () => {
		const before = room();
		const after = room({ live: false });
		expect(liveEndIn(state(after, [seated(LUNA, 'live_ended')]), before, after, false)).toBe(
			undefined,
		);
		expect(liveEndIn(state(after, [seated(MAR)]), before, after, false)).toBeUndefined();
	});

	it('skips an off-shape event, and one of a reason it doesn’t know', () => {
		const before = room({ live: false, first: false });
		const after = room({ live: false, first: false, member: true });
		const offShape = { type: 'audience_seated', data: { who: MAR } };
		expect(liveEndIn(state(after, [offShape]), before, after, false)).toBeUndefined();
		expect(liveEndIn(state(after, [seated(MAR, 'luck')]), before, after, false)).toBeUndefined();
	});

	it('tells the audience, while a game runs, that it comes in as the game ends', () => {
		const before = room({ game: RUNNING });
		const after = room({ live: false, game: RUNNING });
		expect(liveEndIn(state(after), before, after, false)).toBe('later');
	});

	it('tells the audience nothing more in the lobby, where it seats them, or leaves them', () => {
		const before = room();
		const after = room({ live: false });
		expect(liveEndIn(state(after), before, after, false)).toBeUndefined();
	});

	it('tells nothing where the host’s own door stays on as the stream ends', () => {
		const before = room({ game: RUNNING });
		const after = room({ live: false, first: true, game: RUNNING });
		expect(liveEndIn(state(after), before, after, false)).toBeUndefined();
	});

	it('tells nothing where the host turns their own door off with nobody streaming', () => {
		const before = room({ live: false, first: true, game: RUNNING });
		const after = room({ live: false, first: false, game: RUNNING });
		expect(liveEndIn(state(after), before, after, false)).toBeUndefined();
	});

	it('tells nothing to one in the audience with their own streamer mode on', () => {
		const before = room({ game: RUNNING });
		const after = room({ live: false, game: RUNNING });
		expect(liveEndIn(state(after), before, after, true)).toBeUndefined();
	});

	it('tells nothing to the room’s members as the stream ends mid-game', () => {
		const before = room({ game: RUNNING, member: true });
		const after = room({ live: false, game: RUNNING, member: true });
		expect(liveEndIn(state(after), before, after, false)).toBeUndefined();
	});

	it('hears nothing in a message with no events', () => {
		const after = room({ live: false, game: RUNNING });
		const presence: ServerMessage = { t: 'presence', online: [] };
		expect(liveEndIn(presence, room({ game: RUNNING }), after, false)).toBeUndefined();
	});
});

/** A stay whose connection tells what the test sets, and the room's messages after it. */
function fakeStay() {
	let state: RoomConnectionState = { phase: 'connecting' };
	const listeners = new Set<(message: ServerMessage) => void>();
	const connection = {
		get state() {
			return state;
		},
		onMessage(listener: (message: ServerMessage) => void) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
	} as unknown as RoomConnection;
	return {
		connection,
		/** The room takes `message` in, which leaves it at `next`, and then tells it. */
		receive(message: ServerMessage, next: RoomConnectionState) {
			state = next;
			for (const listener of [...listeners]) listener(message);
		},
	};
}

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

describe('the notice that the stream ended', () => {
	const setUp = (on = false) => {
		const rooms = fakeRooms();
		const clock = fakeClock();
		const note = followLiveEnd({ rooms, mode: { on }, timers: clock.timers });
		const seen: (LiveEnd | null)[] = [];
		note.subscribe((now) => seen.push(now));
		const stay = fakeStay();
		rooms.enter(stay.connection);
		const welcome = (snapshot: RoomSnapshot) =>
			stay.receive({ t: 'welcome' } as ServerMessage, { phase: 'in', room: snapshot });
		const change = (snapshot: RoomSnapshot, events: readonly RoomEvent[] = []) =>
			stay.receive(state(snapshot, events), { phase: 'in', room: snapshot });
		return { rooms, clock, note, seen, welcome, change };
	};

	it('shows to the audience mid-game as the stream ends, then that it’s in, for a few seconds each', () => {
		const { clock, note, seen, welcome, change } = setUp();
		welcome(room({ game: RUNNING }));
		expect(note.state).toBeNull();
		change(room({ live: false, game: RUNNING }));
		expect(note.state).toBe('later');
		clock.advance(LIVE_END_NOTE_MS - 1);
		expect(note.state).toBe('later');
		clock.advance(1);
		expect(note.state).toBeNull();
		const member = room({ live: false, member: true });
		change(member, [seated(MAR, 'live_ended')]);
		expect(note.state).toBe('seated');
		clock.advance(LIVE_END_NOTE_MS);
		expect(seen).toEqual([null, 'later', null, 'seated', null]);
	});

	it('shows once to the one seated, whichever comes first, the event or their welcome', () => {
		const { note, welcome, change } = setUp();
		welcome(room());
		const member = room({ live: false, member: true });
		welcome(member);
		expect(note.state).toBeNull();
		change(member, [seated(MAR, 'live_ended')]);
		expect(note.state).toBe('seated');
	});

	it('never tells a change across a welcome, which starts the room over', () => {
		const { note, welcome } = setUp();
		welcome(room({ game: RUNNING }));
		welcome(room({ live: false, game: RUNNING }));
		expect(note.state).toBeNull();
	});

	it('shows nothing to one in the audience with their streamer mode on', () => {
		const { note, welcome, change } = setUp(true);
		welcome(room({ game: RUNNING }));
		change(room({ live: false, game: RUNNING }));
		expect(note.state).toBeNull();
	});

	it('goes with the stay', () => {
		const { rooms, note, welcome, change } = setUp();
		welcome(room({ game: RUNNING }));
		change(room({ live: false, game: RUNNING }));
		expect(note.state).toBe('later');
		rooms.leave();
		expect(note.state).toBeNull();
	});
});
