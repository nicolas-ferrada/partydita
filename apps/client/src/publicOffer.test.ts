import {
	UNAVAILABLE,
	type ActivityPeople,
	type Capability,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
	type Timers,
} from '@partydita/core';
import type { GameState, RoomPlayer, RoomRef, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { Step } from './maintenance';
import { aloneIn, aloneInRoom, ALONE_MS, createPublicOffer, type OfferState } from './publicOffer';
import type { Found, Rooms, RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const BOT = 'p-b07';
const CALL: RoomRef = { roomId: 'c4b1'.repeat(16), code: 'CALL' };
const PUBLIC: RoomRef = { roomId: 'd9e8'.repeat(16), code: 'PUBL' };
const GAME: GameState = { id: 'quiz', phase: 'question', deadline: null, view: {} };

const player = (id: string, platform = 'discord'): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform,
	avatar: null,
	character: null,
	level: 1,
});

/** The Activity's room with Luna in it, and whoever else `players` and `online` say. */
function room({
	players = [player(LUNA)],
	online = [LUNA],
	game = null,
	extra = {},
}: {
	players?: RoomPlayer[];
	online?: string[];
	game?: GameState | null;
	extra?: Partial<RoomSnapshot>;
} = {}): RoomSnapshot {
	const view: RoomView = {
		id: CALL.roomId,
		code: CALL.code,
		seq: 1,
		step: 0,
		hostId: LUNA,
		players,
		contentLocale: 'es',
		selectedGame: null,
		game,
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
	return { you: LUNA, seq: 1, view, private: null, online, ...extra };
}

const IN_ALONE: RoomConnectionState = { phase: 'in', room: room() };
const WITH_SOL: RoomConnectionState = {
	phase: 'in',
	room: room({ players: [player(LUNA), player(SOL)], online: [LUNA, SOL] }),
};

/** A stay whose connection tells what the test sets, as a real one does on every change. */
function fakeStay(state: RoomConnectionState = IN_ALONE) {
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

/** The player's way into rooms: in the Activity's room, which the test moves them out of. */
function fakeRooms(found: () => Promise<Found> = () => Promise.resolve({ room: PUBLIC })) {
	let state: RoomsState = { kind: 'finding', way: 'activity' };
	const runs = new Set<(state: RoomsState) => void>();
	const moves: [RoomRef, string | undefined][] = [];
	let looks = 0;
	const tell = (next: RoomsState) => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	const rooms: Pick<Rooms, 'subscribe' | 'state' | 'findPublic' | 'move'> = {
		subscribe(run) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		get state() {
			return state;
		},
		findPublic: () => {
			looks += 1;
			return found();
		},
		move: (to, way) => {
			moves.push([to, way]);
		},
	};
	return {
		rooms,
		moves,
		looks: () => looks,
		enter: (connection: RoomConnection, way: 'activity' | 'public' = 'activity') =>
			tell({ kind: 'room', room: way === 'activity' ? CALL : PUBLIC, way, connection }),
		leave: () => tell({ kind: 'finding', way: 'activity' }),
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

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** The offer in the Activity's room, Luna alone in it and in the Activity, unless told. */
function setUp(found?: () => Promise<Found>) {
	const rooms = fakeRooms(found);
	const people = fakePeople();
	const clock = fakeClock();
	const steps: Step[] = [];
	const offer = createPublicOffer({
		rooms: rooms.rooms,
		people: people.people,
		timers: clock.timers,
		onMaintenance: (step) => steps.push(step),
	});
	const seen: OfferState[] = [];
	offer.subscribe((state) => seen.push(state));
	const stay = fakeStay();
	rooms.enter(stay.connection);
	people.tell(1);
	return { rooms, people, clock, steps, offer, seen, stay };
}

describe('aloneInRoom', () => {
	it('is the player alone in the room, with no game running, whoever has the Activity open', () => {
		expect(aloneInRoom(IN_ALONE)).toBe(true);
		const players = [player(LUNA), player(BOT, 'bot'), player(SOL)];
		expect(aloneInRoom({ phase: 'in', room: room({ players, online: [LUNA, BOT] }) })).toBe(true);
	});

	it('is never with someone else in the room or its audience, during a game, or out of it', () => {
		expect(aloneInRoom(WITH_SOL)).toBe(false);
		const watched = room();
		const audience = { ...watched.view.audience, count: 1 };
		expect(
			aloneInRoom({ phase: 'in', room: { ...watched, view: { ...watched.view, audience } } }),
		).toBe(false);
		expect(aloneInRoom({ phase: 'in', room: room({ game: GAME }) })).toBe(false);
		expect(aloneInRoom({ phase: 'reconnecting', room: room() })).toBe(false);
		expect(aloneInRoom(undefined)).toBe(false);
	});
});

describe('aloneIn', () => {
	it('is the player alone in the room and in the Activity, with no game running', () => {
		expect(aloneIn(IN_ALONE, 1)).toBe(true);
	});

	it('counts the room’s bots and those away as nobody', () => {
		const players = [player(LUNA), player(BOT, 'bot'), player(SOL)];
		expect(aloneIn({ phase: 'in', room: room({ players, online: [LUNA, BOT] }) }, 1)).toBe(true);
	});

	it('is never with someone else in the room, or in the Activity', () => {
		expect(aloneIn(WITH_SOL, 1)).toBe(false);
		expect(aloneIn(IN_ALONE, 2)).toBe(false);
	});

	it('is never while a game runs, out of the room, or before the platform says how many', () => {
		expect(aloneIn({ phase: 'in', room: room({ game: GAME }) }, 1)).toBe(false);
		expect(aloneIn({ phase: 'reconnecting', room: room() }, 1)).toBe(false);
		expect(aloneIn({ phase: 'connecting' }, 1)).toBe(false);
		expect(aloneIn(undefined, 1)).toBe(false);
		expect(aloneIn(IN_ALONE, undefined)).toBe(false);
	});

	it('is never from the room’s audience', () => {
		const watching = room({
			players: [player(SOL)],
			online: [SOL],
			extra: { audience: { points: 0 } },
		});
		expect(aloneIn({ phase: 'in', room: watching }, 1)).toBe(false);
	});
});

describe('the offer of a public room', () => {
	it('shows once the player has been alone for a while, and not before', () => {
		const { clock, offer } = setUp();
		clock.advance(ALONE_MS - 1);
		expect(offer.state).toEqual({ kind: 'hidden' });
		clock.advance(1);
		expect(offer.state).toEqual({ kind: 'shown' });
	});

	it('never shows where someone arrives first, and waits anew once they go', () => {
		const { clock, offer, people } = setUp();
		clock.advance(ALONE_MS - 1);
		people.tell(2);
		clock.advance(ALONE_MS);
		expect(offer.state).toEqual({ kind: 'hidden' });
		people.tell(1);
		clock.advance(ALONE_MS - 1);
		expect(offer.state).toEqual({ kind: 'hidden' });
		clock.advance(1);
		expect(offer.state).toEqual({ kind: 'shown' });
	});

	it('goes away as someone opens the Activity, or comes into the room', () => {
		const { clock, offer, people, stay } = setUp();
		clock.advance(ALONE_MS);
		people.tell(2);
		expect(offer.state).toEqual({ kind: 'hidden' });
		people.tell(1);
		clock.advance(ALONE_MS);
		stay.set(WITH_SOL);
		expect(offer.state).toEqual({ kind: 'hidden' });
	});

	it('never shows while a game runs', () => {
		const { clock, offer, stay } = setUp();
		stay.set({ phase: 'in', room: room({ game: GAME }) });
		clock.advance(ALONE_MS * 2);
		expect(offer.state).toEqual({ kind: 'hidden' });
	});

	it('never shows where the platform can’t tell who has the Activity open', () => {
		const rooms = fakeRooms();
		const clock = fakeClock();
		const offer = createPublicOffer({
			rooms: rooms.rooms,
			people: UNAVAILABLE,
			timers: clock.timers,
			onMaintenance: () => {},
		});
		rooms.enter(fakeStay().connection);
		clock.advance(ALONE_MS * 2);
		expect(offer.state).toEqual({ kind: 'hidden' });
	});

	it('never shows before the platform says how many have the Activity open', () => {
		const rooms = fakeRooms();
		const clock = fakeClock();
		const offer = createPublicOffer({
			rooms: rooms.rooms,
			people: fakePeople().people,
			timers: clock.timers,
			onMaintenance: () => {},
		});
		rooms.enter(fakeStay().connection);
		clock.advance(ALONE_MS * 2);
		expect(offer.state).toEqual({ kind: 'hidden' });
	});

	it('never shows in a room other than the Activity’s', () => {
		const rooms = fakeRooms();
		const people = fakePeople();
		const clock = fakeClock();
		const offer = createPublicOffer({
			rooms: rooms.rooms,
			people: people.people,
			timers: clock.timers,
			onMaintenance: () => {},
		});
		rooms.enter(fakeStay().connection, 'public');
		people.tell(1);
		clock.advance(ALONE_MS * 2);
		expect(offer.state).toEqual({ kind: 'hidden' });
	});

	it('closed, stays away for this stay, and comes again in the next', () => {
		const { clock, offer, rooms } = setUp();
		clock.advance(ALONE_MS);
		offer.close();
		expect(offer.state).toEqual({ kind: 'hidden' });
		clock.advance(ALONE_MS * 2);
		expect(offer.state).toEqual({ kind: 'hidden' });
		rooms.leave();
		rooms.enter(fakeStay().connection);
		clock.advance(ALONE_MS);
		expect(offer.state).toEqual({ kind: 'shown' });
	});
});

describe('showing the offer at once', () => {
	it('shows the card to a player alone, without waiting, and it stays as the wait runs out', () => {
		const { clock, offer, seen } = setUp();
		offer.showNow();
		expect(offer.state).toEqual({ kind: 'shown' });
		clock.advance(ALONE_MS);
		expect(offer.state).toEqual({ kind: 'shown' });
		expect(seen.filter(({ kind }) => kind === 'shown')).toHaveLength(1);
	});

	it('goes as anyone arrives after, as the card does', () => {
		const { offer, people } = setUp();
		offer.showNow();
		people.tell(2);
		expect(offer.state).toEqual({ kind: 'hidden' });
	});

	it('shows nothing with someone else in the Activity or the room, or a game running', () => {
		const first = setUp();
		first.people.tell(2);
		first.offer.showNow();
		expect(first.offer.state).toEqual({ kind: 'hidden' });
		const second = setUp();
		second.stay.set(WITH_SOL);
		second.offer.showNow();
		expect(second.offer.state).toEqual({ kind: 'hidden' });
		const third = setUp();
		third.stay.set({ phase: 'in', room: room({ game: GAME }) });
		third.offer.showNow();
		expect(third.offer.state).toEqual({ kind: 'hidden' });
	});

	it('shows nothing once the player put the card away in this stay', () => {
		const { clock, offer } = setUp();
		clock.advance(ALONE_MS);
		offer.close();
		offer.showNow();
		expect(offer.state).toEqual({ kind: 'hidden' });
	});

	it('shows nothing outside the Activity’s room, or where the platform can’t tell', () => {
		const rooms = fakeRooms();
		const people = fakePeople();
		const offer = createPublicOffer({
			rooms: rooms.rooms,
			people: people.people,
			timers: fakeClock().timers,
			onMaintenance: () => {},
		});
		rooms.enter(fakeStay().connection, 'public');
		people.tell(1);
		offer.showNow();
		expect(offer.state).toEqual({ kind: 'hidden' });
		const unknown = createPublicOffer({
			rooms: rooms.rooms,
			people: UNAVAILABLE,
			timers: fakeClock().timers,
			onMaintenance: () => {},
		});
		rooms.enter(fakeStay().connection);
		unknown.showNow();
		expect(unknown.state).toEqual({ kind: 'hidden' });
	});

	it('leaves a look on its way, or a failure on the card, as they are', async () => {
		const { clock, offer } = setUp(() => Promise.resolve({ failure: 'room.serversFull' }));
		clock.advance(ALONE_MS);
		await offer.go();
		offer.showNow();
		expect(offer.state).toEqual({ kind: 'failed', failure: 'room.serversFull' });
	});
});

describe('going to a public room from the offer', () => {
	it('looks for one while the player stays, then moves them there as public', async () => {
		let answer: (found: Found) => void = () => {};
		const { clock, offer, rooms } = setUp(
			() =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		);
		clock.advance(ALONE_MS);
		const going = offer.go();
		expect(offer.state).toEqual({ kind: 'finding' });
		expect(rooms.moves).toEqual([]);
		answer({ room: PUBLIC });
		await going;
		expect(rooms.moves).toEqual([[PUBLIC, 'public']]);
		expect(offer.state).toEqual({ kind: 'hidden' });
	});

	it('does nothing where the card doesn’t show, or a look is on its way', async () => {
		const { clock, offer, rooms } = setUp(() => new Promise(() => {}));
		await offer.go();
		expect(rooms.looks()).toBe(0);
		clock.advance(ALONE_MS);
		void offer.go();
		void offer.go();
		expect(rooms.looks()).toBe(1);
	});

	it('stays on the card while someone arrives during the look: the player asked', async () => {
		let answer: (found: Found) => void = () => {};
		const { clock, offer, rooms, people } = setUp(
			() =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		);
		clock.advance(ALONE_MS);
		const going = offer.go();
		people.tell(2);
		expect(offer.state).toEqual({ kind: 'finding' });
		answer({ room: PUBLIC });
		await going;
		expect(rooms.moves).toEqual([[PUBLIC, 'public']]);
	});

	it('says why no room came, on the card, which offers going again', async () => {
		const answers: Found[] = [{ failure: 'room.serversFull' }, { room: PUBLIC }];
		const { clock, offer, rooms } = setUp(() => Promise.resolve(answers.shift()!));
		clock.advance(ALONE_MS);
		await offer.go();
		expect(offer.state).toEqual({ kind: 'failed', failure: 'room.serversFull' });
		expect(rooms.moves).toEqual([]);
		await offer.go();
		expect(rooms.moves).toEqual([[PUBLIC, 'public']]);
	});

	it('meeting the server’s maintenance, shows its screen, whose Try again looks again', async () => {
		const answers: Found[] = [{ maintenance: true }, { room: PUBLIC }];
		const { clock, offer, rooms, steps } = setUp(() => Promise.resolve(answers.shift()!));
		clock.advance(ALONE_MS);
		await offer.go();
		expect(offer.state).toEqual({ kind: 'shown' });
		expect(steps).toHaveLength(1);
		await steps[0]!();
		expect(rooms.moves).toEqual([[PUBLIC, 'public']]);
	});

	it('drops what a look finds once the player is no longer where they asked', async () => {
		let answer: (found: Found) => void = () => {};
		const { clock, offer, rooms } = setUp(
			() =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		);
		clock.advance(ALONE_MS);
		const going = offer.go();
		rooms.leave();
		answer({ room: PUBLIC });
		await going;
		await settle();
		expect(rooms.moves).toEqual([]);
		expect(offer.state).toEqual({ kind: 'hidden' });
	});
});
