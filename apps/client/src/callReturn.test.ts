import {
	UNAVAILABLE,
	type ActivityPeople,
	type Capability,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
	type Timers,
} from '@partydita/core';
import type { GameState, RoomMove, RoomPlayer, RoomRef, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { betweenGames, followCallReturn, RETURN_MS } from './callReturn';
import type { Rooms, RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const CALL: RoomRef = { roomId: 'c4b1'.repeat(16), code: 'CALL' };
const PUBLIC: RoomRef = { roomId: 'd9e8'.repeat(16), code: 'PUBL' };
const FULLER: RoomRef = { roomId: 'f1e2'.repeat(16), code: 'FULL' };
const GAME: GameState = { id: 'quiz', phase: 'question', deadline: null, view: {} };
const MOVE: RoomMove = { people: 6, until: 10_000, stay: [] };

const player = (id: string): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: 'discord',
	avatar: null,
	character: null,
	level: 1,
});

/** A public room's lobby with Luna and Sol in it, as `view` changes it. */
function room(view: Partial<RoomView> = {}, extra: Partial<RoomSnapshot> = {}): RoomSnapshot {
	return {
		you: LUNA,
		seq: 1,
		view: {
			id: PUBLIC.roomId,
			code: PUBLIC.code,
			seq: 1,
			step: 0,
			hostId: null,
			public: true,
			players: [player(LUNA), player(SOL)],
			contentLocale: 'es',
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
			...view,
		},
		private: null,
		online: [LUNA, SOL],
		...extra,
	};
}

const inRoom = (view?: Partial<RoomView>): RoomConnectionState => ({
	phase: 'in',
	room: room(view),
});
/** The same room, but one that isn’t public, as the Activity’s. */
function notPublic(): RoomSnapshot {
	const snapshot = room();
	const view: { -readonly [K in keyof RoomView]: RoomView[K] } = { ...snapshot.view };
	delete view.public;
	return { ...snapshot, view };
}
const LOBBY = inRoom();
const PLAYING = inRoom({ game: GAME });

/** A stay whose connection tells what the test sets, as a real one does on every change. */
function fakeStay(state: RoomConnectionState = LOBBY) {
	let now = state;
	const runs = new Set<(state: RoomConnectionState) => void>();
	const connection = {
		subscribe(run: (state: RoomConnectionState) => void) {
			runs.add(run);
			run(now);
			return () => runs.delete(run);
		},
	} as unknown as RoomConnection;
	return {
		connection,
		set(next: RoomConnectionState) {
			now = next;
			for (const run of [...runs]) run(now);
		},
	};
}

/** The player's way into rooms, which the test moves from the Activity's room and back. */
function fakeRooms() {
	let state: RoomsState = { kind: 'finding', way: 'activity' };
	const runs = new Set<(state: RoomsState) => void>();
	let leaves = 0;
	const tell = (next: RoomsState) => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	const rooms: Pick<Rooms, 'subscribe' | 'state' | 'leave'> = {
		subscribe(run) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		get state() {
			return state;
		},
		leave: () => {
			leaves += 1;
		},
	};
	return {
		rooms,
		leaves: () => leaves,
		home: (connection = fakeStay({ phase: 'in', room: notPublic() }).connection) =>
			tell({ kind: 'room', room: CALL, way: 'activity', connection }),
		/** Into a public room, from the Activity's room, unless `homeElsewhere` says otherwise. */
		away: (connection: RoomConnection, homeElsewhere = true, to = PUBLIC) =>
			tell({
				kind: 'room',
				room: to,
				way: 'public',
				connection,
				...(homeElsewhere ? { homeElsewhere: true } : {}),
			}),
		between: () => tell({ kind: 'finding', way: 'public' }),
	};
}

/** How many have the Activity open, as the test says it. */
function fakePeople() {
	const runs = new Set<(count: number) => void>();
	const people: Capability<ActivityPeople> = {
		available: true,
		follow(run) {
			runs.add(run);
			return () => runs.delete(run);
		},
	};
	return {
		people,
		tell(count: number) {
			for (const run of [...runs]) run(count);
		},
	};
}

/** Timers that run only when the test moves the time on, and the time they run on. */
function fakeClock() {
	let now = 1_000;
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
		now: () => now,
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
 * The way back for Luna, who was alone in the Activity's room and went from it to a public room,
 * whose stay starts as `state` says.
 */
function setUp(state: RoomConnectionState = LOBBY) {
	const rooms = fakeRooms();
	const people = fakePeople();
	const clock = fakeClock();
	const back = followCallReturn({
		rooms: rooms.rooms,
		people: people.people,
		timers: clock.timers,
		now: clock.now,
	});
	rooms.home();
	people.tell(1);
	const stay = fakeStay(state);
	rooms.away(stay.connection);
	return { rooms, people, clock, back, stay };
}

describe('betweenGames', () => {
	it('is the player in a public room’s lobby', () => {
		expect(betweenGames(LOBBY)).toBe(true);
	});

	it('is never while a game runs, or out of the room', () => {
		expect(betweenGames(PLAYING)).toBe(false);
		expect(betweenGames({ phase: 'reconnecting', room: room() })).toBe(false);
		expect(betweenGames({ phase: 'connecting' })).toBe(false);
		expect(betweenGames(undefined)).toBe(false);
	});

	it('is never in a room that isn’t public', () => {
		expect(betweenGames({ phase: 'in', room: notPublic() })).toBe(false);
	});

	it('is never while the room’s own move is on its way to the player', () => {
		expect(betweenGames(inRoom({ move: MOVE }))).toBe(false);
		expect(betweenGames(inRoom({ move: { ...MOVE, stay: [LUNA] } }))).toBe(true);
	});

	it('is never from the room’s audience', () => {
		const watching = room({ players: [player(SOL)] }, { audience: { points: 0 } });
		expect(betweenGames({ phase: 'in', room: watching })).toBe(false);
	});
});

describe('the way back to the Activity’s room', () => {
	it('counts down as someone opens the Activity, then leaves the public room for home', () => {
		const { back, clock, people, rooms } = setUp();
		expect(back.state).toEqual({ kind: 'none' });
		people.tell(2);
		expect(back.state).toEqual({ kind: 'counting', until: clock.now() + RETURN_MS });
		clock.advance(RETURN_MS - 1);
		expect(rooms.leaves()).toBe(0);
		clock.advance(1);
		expect(rooms.leaves()).toBe(1);
		expect(back.state).toEqual({ kind: 'none' });
	});

	it('waits for the game the player is in to end, never mid-game', () => {
		const { back, clock, people, rooms, stay } = setUp(PLAYING);
		people.tell(2);
		clock.advance(RETURN_MS * 3);
		expect(back.state).toEqual({ kind: 'none' });
		expect(rooms.leaves()).toBe(0);
		stay.set(LOBBY);
		expect(back.state.kind).toBe('counting');
		clock.advance(RETURN_MS);
		expect(rooms.leaves()).toBe(1);
	});

	it('stops as a game starts during the countdown, and counts again once it ends', () => {
		const { back, clock, people, rooms, stay } = setUp();
		people.tell(2);
		clock.advance(RETURN_MS / 2);
		stay.set(PLAYING);
		expect(back.state).toEqual({ kind: 'none' });
		clock.advance(RETURN_MS);
		expect(rooms.leaves()).toBe(0);
		stay.set(LOBBY);
		expect(back.state).toEqual({ kind: 'counting', until: clock.now() + RETURN_MS });
	});

	it('waits while the public room takes its people to a fuller one, and goes on from there', () => {
		const { back, clock, people, rooms, stay } = setUp();
		stay.set(inRoom({ move: MOVE }));
		people.tell(2);
		expect(back.state).toEqual({ kind: 'none' });
		rooms.between();
		rooms.away(fakeStay(LOBBY).connection, true, FULLER);
		expect(back.state.kind).toBe('counting');
		clock.advance(RETURN_MS);
		expect(rooms.leaves()).toBe(1);
	});

	it('stops when whoever opened the Activity closes it again', () => {
		const { back, clock, people, rooms } = setUp();
		people.tell(2);
		people.tell(1);
		expect(back.state).toEqual({ kind: 'none' });
		clock.advance(RETURN_MS);
		expect(rooms.leaves()).toBe(0);
	});

	it('counts none of the friends who had it open as the player left, only someone new', () => {
		const rooms = fakeRooms();
		const people = fakePeople();
		const clock = fakeClock();
		const back = followCallReturn({
			rooms: rooms.rooms,
			people: people.people,
			timers: clock.timers,
			now: clock.now,
		});
		rooms.home();
		// Ana and Sol were in the call's room too as the player left it for a public room.
		people.tell(3);
		rooms.away(fakeStay(LOBBY).connection);
		expect(back.state).toEqual({ kind: 'none' });
		clock.advance(RETURN_MS);
		expect(rooms.leaves()).toBe(0);
		people.tell(4);
		expect(back.state.kind).toBe('counting');
	});

	it('counts someone who opens it after another closed it, while the player was away', () => {
		const rooms = fakeRooms();
		const people = fakePeople();
		const clock = fakeClock();
		const back = followCallReturn({
			rooms: rooms.rooms,
			people: people.people,
			timers: clock.timers,
			now: clock.now,
		});
		rooms.home();
		// Sol was there too as the player left for a public room, and then closed the Activity.
		people.tell(2);
		const stay = fakeStay(PLAYING);
		rooms.away(stay.connection);
		people.tell(1);
		people.tell(2);
		stay.set(LOBBY);
		expect(back.state.kind).toBe('counting');
	});

	it('“Stay” keeps the player, until someone else opens the Activity', () => {
		const { back, clock, people, rooms } = setUp();
		people.tell(2);
		back.stay();
		expect(back.state).toEqual({ kind: 'none' });
		clock.advance(RETURN_MS * 3);
		expect(rooms.leaves()).toBe(0);
		people.tell(3);
		expect(back.state.kind).toBe('counting');
	});

	it('never counts for a player who came to the public room some other way', () => {
		const rooms = fakeRooms();
		const people = fakePeople();
		const clock = fakeClock();
		const back = followCallReturn({
			rooms: rooms.rooms,
			people: people.people,
			timers: clock.timers,
			now: clock.now,
		});
		people.tell(1);
		rooms.away(fakeStay().connection, false);
		people.tell(2);
		expect(back.state).toEqual({ kind: 'none' });
	});

	it('never counts in the Activity’s room itself', () => {
		const rooms = fakeRooms();
		const people = fakePeople();
		const back = followCallReturn({
			rooms: rooms.rooms,
			people: people.people,
			timers: fakeClock().timers,
			now: () => 0,
		});
		rooms.home(fakeStay(LOBBY).connection);
		people.tell(1);
		people.tell(2);
		expect(back.state).toEqual({ kind: 'none' });
	});

	it('never counts where the platform can’t tell who has the Activity open', () => {
		const rooms = fakeRooms();
		const back = followCallReturn({
			rooms: rooms.rooms,
			people: UNAVAILABLE,
			timers: fakeClock().timers,
			now: () => 0,
		});
		rooms.home();
		rooms.away(fakeStay().connection);
		expect(back.state).toEqual({ kind: 'none' });
	});

	it('back home, starts over: whoever is there by then is nobody new', () => {
		const { back, people, rooms } = setUp();
		people.tell(2);
		rooms.home();
		expect(back.state).toEqual({ kind: 'none' });
		rooms.away(fakeStay().connection);
		expect(back.state).toEqual({ kind: 'none' });
		people.tell(3);
		expect(back.state.kind).toBe('counting');
	});
});
