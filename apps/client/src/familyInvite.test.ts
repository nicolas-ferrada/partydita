import type {
	Capability,
	InviteOutcome,
	PreferenceStorage,
	RoomConnection,
	RoomConnectionState,
	RoomSnapshot,
} from '@partydita/core';
import {
	GAME_OVER_PHASE,
	type GameState,
	type LastResult,
	type RoomPlayer,
	type RoomRef,
	type RoomView,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	createFamilyInvite,
	dayOf,
	FAMILY_SHOWN_KEY,
	podiumEnded,
	type FamilyState,
} from './familyInvite';
import { createStore } from './gameHost/store';
import type { Found, Home, Rooms, RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const PUBLIC: RoomRef = { roomId: 'd9e8'.repeat(16), code: 'PUBL' };
const MINE: RoomRef = { roomId: 'b7d2'.repeat(16), code: 'HOME' };
const PODIUM: GameState = { id: 'quiz', phase: GAME_OVER_PHASE, deadline: null, view: {} };
const PLAYING: GameState = { id: 'quiz', phase: 'question', deadline: null, view: {} };
const RESULT: LastResult = {
	gameId: 'quiz',
	scores: { [LUNA]: 3, [SOL]: 5 },
	winners: [SOL],
	at: 1,
};
/** Christmas Eve, in the evening, on the device's own calendar. */
const EVE = new Date(2026, 11, 24, 21).getTime();
const DAY_MS = 24 * 60 * 60 * 1000;

const player = (id: string): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

/** A public room with Luna and Sol in it, its game and its last result as the test says. */
function room({
	game = null,
	lastResult = RESULT,
	isPublic = true,
	extra = {},
}: {
	game?: GameState | null;
	lastResult?: LastResult | null;
	isPublic?: boolean;
	extra?: Partial<RoomSnapshot>;
} = {}): RoomSnapshot {
	const view: RoomView = {
		id: PUBLIC.roomId,
		code: PUBLIC.code,
		seq: 1,
		step: 0,
		hostId: isPublic ? null : SOL,
		...(isPublic ? { public: true as const } : {}),
		players: [player(LUNA), player(SOL)],
		contentLocale: 'es',
		selectedGame: null,
		game,
		lastResult,
		session: { played: 1, since: null, awardsFrom: 5 },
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
	return { you: LUNA, seq: 1, view, private: null, online: [LUNA, SOL], ...extra };
}

const AT_PODIUM: RoomConnectionState = { phase: 'in', room: room({ game: PODIUM }) };
const IN_LOBBY: RoomConnectionState = { phase: 'in', room: room() };
const PLAYING_AGAIN: RoomConnectionState = { phase: 'in', room: room({ game: PLAYING }) };

/** A stay whose connection tells what the test sets, as a real one does on every change. */
function fakeStay(state: RoomConnectionState = { phase: 'in', room: room({ game: PLAYING }) }) {
	let now = state;
	const runs = new Set<(state: RoomConnectionState) => void>();
	const connection = {
		subscribe(run: (state: RoomConnectionState) => void) {
			runs.add(run);
			run(now);
			return () => runs.delete(run);
		},
	} as unknown as RoomConnection;
	const set = (next: RoomConnectionState) => {
		now = next;
		for (const run of [...runs]) run(now);
	};
	return {
		connection,
		set,
		/** The game's podium, then the room's lobby. */
		endGame() {
			set(AT_PODIUM);
			set(IN_LOBBY);
		},
	};
}

/** The player's way into rooms, in the public room, whose own room the test answers. */
function fakeRooms(home: Home, found: () => Promise<Found>) {
	let state: RoomsState = { kind: 'finding', way: 'public' };
	const runs = new Set<(state: RoomsState) => void>();
	const moves: [RoomRef, string | undefined][] = [];
	let looks = 0;
	const tell = (next: RoomsState) => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	const rooms: Pick<Rooms, 'subscribe' | 'home' | 'findMine' | 'move'> = {
		subscribe(run) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		home,
		findMine: () => {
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
		enter: (connection: RoomConnection) =>
			tell({ kind: 'room', room: PUBLIC, way: 'public', connection }),
		leave: () => tell({ kind: 'finding', way: 'mine' }),
	};
}

/**
 * The device's preferences, or none where it can't keep them, or a full one that refuses to save,
 * still holding what it kept before.
 */
function fakeStorage(kept: boolean | 'full' = true, before: Record<string, string> = {}) {
	const saved = new Map<string, string>(Object.entries(before));
	const storage: Capability<PreferenceStorage> = kept
		? {
				available: true,
				get: (key) => saved.get(key),
				set: (key, value) => {
					if (kept === 'full') return false;
					saved.set(key, value);
					return true;
				},
			}
		: { available: false };
	return { storage, saved };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

interface SetUp {
	readonly home?: Home;
	readonly invites?: boolean;
	readonly found?: () => Promise<Found>;
	readonly storage?: ReturnType<typeof fakeStorage>;
}

/** The card in the public room, Luna playing a game there, on Christmas Eve. */
function setUp({
	home = 'mine',
	invites = true,
	found = () => Promise.resolve({ room: MINE }),
	storage = fakeStorage(),
}: SetUp = {}) {
	const rooms = fakeRooms(home, found);
	const afterGame = createStore<unknown>(null);
	const invited: string[] = [];
	const notes: [string, Promise<InviteOutcome>][] = [];
	const order: string[] = [];
	let time = EVE;
	const shared = Promise.resolve<InviteOutcome>('shared');
	const family = createFamilyInvite({
		rooms: rooms.rooms,
		invite: invites
			? (code) => {
					invited.push(code);
					order.push('invite');
					return shared;
				}
			: undefined,
		invited: { follow: (code, sent) => notes.push([code, sent]) },
		views: { back: () => order.push('back') },
		afterGame,
		storage: storage.storage,
		now: () => time,
	});
	const seen: FamilyState[] = [];
	family.subscribe((state) => seen.push(state));
	const stay = fakeStay();
	rooms.enter(stay.connection);
	return {
		rooms,
		afterGame,
		invited,
		notes,
		order,
		shared,
		family,
		seen,
		stay,
		storage,
		nextDay: () => {
			time += DAY_MS;
		},
	};
}

describe('dayOf', () => {
	it('is the day on the device’s own calendar', () => {
		expect(dayOf(EVE)).toBe('2026-12-24');
		expect(dayOf(new Date(2027, 0, 5, 0, 1).getTime())).toBe('2027-01-05');
		expect(dayOf(new Date(2026, 11, 31, 23, 59).getTime())).toBe('2026-12-31');
	});
});

describe('podiumEnded', () => {
	it('is a public room back in its lobby from the podium of a game the player had a seat in', () => {
		expect(podiumEnded(room({ game: PODIUM }), room())).toBe(true);
	});

	it('is never in a room that isn’t public', () => {
		expect(podiumEnded(room({ game: PODIUM, isPublic: false }), room({ isPublic: false }))).toBe(
			false,
		);
	});

	it('is never while a game runs, nor from a phase that isn’t its podium', () => {
		expect(podiumEnded(room({ game: PODIUM }), room({ game: PLAYING }))).toBe(false);
		expect(podiumEnded(room({ game: PLAYING }), room())).toBe(false);
		expect(podiumEnded(room(), room())).toBe(false);
	});

	it('is never for one who only watched, nor from the room’s audience', () => {
		const watched: LastResult = { ...RESULT, scores: { [SOL]: 5 } };
		expect(podiumEnded(room({ game: PODIUM }), room({ lastResult: watched }))).toBe(false);
		expect(podiumEnded(room({ game: PODIUM }), room({ lastResult: null }))).toBe(false);
		const audience = { audience: { points: 0 } };
		expect(podiumEnded(room({ game: PODIUM, extra: audience }), room({ extra: audience }))).toBe(
			false,
		);
	});
});

describe('the card that invites the family', () => {
	it('shows with the player’s own room, asked for as the podium ends while they stay', async () => {
		const { family, rooms, stay } = setUp();
		stay.set(AT_PODIUM);
		expect(rooms.looks()).toBe(0);
		stay.set(IN_LOBBY);
		expect(rooms.looks()).toBe(1);
		expect(family.state).toEqual({ kind: 'hidden' });
		await settle();
		expect(family.state).toEqual({ kind: 'shown', room: MINE });
		expect(rooms.moves).toEqual([]);
	});

	it('waits for the card after a game to close', async () => {
		const { family, afterGame, stay } = setUp();
		afterGame.set({ mine: null, others: [] });
		stay.endGame();
		await settle();
		expect(family.state).toEqual({ kind: 'hidden' });
		afterGame.set(null);
		expect(family.state).toEqual({ kind: 'shown', room: MINE });
	});

	it('goes as the next game starts, and shows nothing for a room still on its way then', async () => {
		const { family, stay } = setUp();
		stay.endGame();
		await settle();
		stay.set(PLAYING_AGAIN);
		expect(family.state).toEqual({ kind: 'hidden' });

		const later = setUp();
		later.stay.endGame();
		later.stay.set(PLAYING_AGAIN);
		await settle();
		expect(later.family.state).toEqual({ kind: 'hidden' });
	});

	it('never shows as the room plays the same game again straight from its podium', async () => {
		const { family, rooms, stay } = setUp();
		stay.set(AT_PODIUM);
		stay.set(PLAYING_AGAIN);
		await settle();
		expect(rooms.looks()).toBe(0);
		expect(family.state).toEqual({ kind: 'hidden' });
	});

	it('goes as the stay ends, and shows nothing for a room still on its way then', async () => {
		const { family, rooms, stay } = setUp();
		stay.endGame();
		await settle();
		rooms.leave();
		expect(family.state).toEqual({ kind: 'hidden' });

		const later = setUp();
		later.stay.endGame();
		later.rooms.leave();
		await settle();
		expect(later.family.state).toEqual({ kind: 'hidden' });
	});

	it('stays while the room reconnects', async () => {
		const { family, stay } = setUp();
		stay.endGame();
		await settle();
		stay.set({ phase: 'reconnecting', room: room() });
		expect(family.state).toEqual({ kind: 'shown', room: MINE });
	});

	it('shows once a day on the device, its close or its use counting as that day’s', async () => {
		const { family, rooms, stay, storage, nextDay } = setUp();
		stay.endGame();
		await settle();
		expect(storage.saved.get(FAMILY_SHOWN_KEY)).toBe('2026-12-24');
		family.close();
		expect(family.state).toEqual({ kind: 'hidden' });
		stay.set(PLAYING_AGAIN);
		stay.endGame();
		await settle();
		expect(family.state).toEqual({ kind: 'hidden' });
		expect(rooms.looks()).toBe(1);
		nextDay();
		stay.set(PLAYING_AGAIN);
		stay.endGame();
		await settle();
		expect(family.state).toEqual({ kind: 'shown', room: MINE });
		expect(storage.saved.get(FAMILY_SHOWN_KEY)).toBe('2026-12-25');
	});

	it('counts another page’s show on the same device', async () => {
		const storage = fakeStorage();
		const first = setUp({ storage });
		first.stay.endGame();
		await settle();
		const second = setUp({ storage });
		second.stay.endGame();
		await settle();
		expect(second.family.state).toEqual({ kind: 'hidden' });
		expect(second.rooms.looks()).toBe(0);
	});

	it.each([
		{ device: 'with no storage', storage: () => fakeStorage(false) },
		{
			device: 'whose full storage keeps an earlier day',
			storage: () => fakeStorage('full', { [FAMILY_SHOWN_KEY]: '2026-12-23' }),
		},
	])(
		'where the device can’t keep the day ($device), shows once on the page',
		async ({ storage }) => {
			const { family, rooms, stay } = setUp({ storage: storage() });
			stay.endGame();
			await settle();
			expect(family.state).toEqual({ kind: 'shown', room: MINE });
			family.close();
			stay.set(PLAYING_AGAIN);
			stay.endGame();
			await settle();
			expect(family.state).toEqual({ kind: 'hidden' });
			expect(rooms.looks()).toBe(1);
		},
	);

	it.each([
		{ answer: { failure: 'room.tooManyRooms' } as const },
		{ answer: { failure: 'failure.offline' } as const },
		{ answer: { maintenance: true } as const },
	])(
		'shows nothing where the own room doesn’t come ($answer), and tries at the next podium',
		async ({ answer }) => {
			let refused = true;
			const { family, rooms, stay, storage } = setUp({
				found: () => Promise.resolve(refused ? answer : { room: MINE }),
			});
			stay.endGame();
			await settle();
			expect(family.state).toEqual({ kind: 'hidden' });
			expect(storage.saved.has(FAMILY_SHOWN_KEY)).toBe(false);
			refused = false;
			stay.set(PLAYING_AGAIN);
			stay.endGame();
			await settle();
			expect(family.state).toEqual({ kind: 'shown', room: MINE });
			expect(rooms.looks()).toBe(2);
		},
	);

	it('never shows where home is the Activity’s room, nor where the platform can’t invite', async () => {
		for (const options of [{ home: 'activity' }, { invites: false }] as const) {
			const { family, rooms, stay } = setUp(options);
			stay.endGame();
			await settle();
			expect(family.state).toEqual({ kind: 'hidden' });
			expect(rooms.looks()).toBe(0);
		}
	});

	it('never shows after a game the player only watched, nor in a room that isn’t public', async () => {
		const { family, rooms, stay } = setUp();
		stay.set(AT_PODIUM);
		stay.set({ phase: 'in', room: room({ lastResult: { ...RESULT, scores: { [SOL]: 5 } } }) });
		const other = setUp();
		other.stay.set({ phase: 'in', room: room({ game: PODIUM, isPublic: false }) });
		other.stay.set({ phase: 'in', room: room({ isPublic: false }) });
		await settle();
		expect(family.state).toEqual({ kind: 'hidden' });
		expect(other.family.state).toEqual({ kind: 'hidden' });
		expect(rooms.looks() + other.rooms.looks()).toBe(0);
	});

	it('invites to the own room straight from the press, then takes the player there, in the plaza', async () => {
		const { family, rooms, stay, invited, notes, order, shared } = setUp();
		stay.endGame();
		await settle();
		family.go();
		expect(invited).toEqual([MINE.code]);
		expect(order).toEqual(['invite', 'back']);
		expect(notes).toEqual([[MINE.code, shared]]);
		expect(rooms.moves).toEqual([[MINE, 'mine']]);
		expect(family.state).toEqual({ kind: 'hidden' });
	});

	it('does nothing on a press where the card doesn’t show', () => {
		const { family, rooms, invited } = setUp();
		family.go();
		expect(invited).toEqual([]);
		expect(rooms.moves).toEqual([]);
	});
});
