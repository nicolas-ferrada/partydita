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
import { atPodium, createFamilyInvite, dayOf, FAMILY_SHOWN_KEY } from './familyInvite';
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

const player = (id: string, role: RoomPlayer['role'] = 'player'): RoomPlayer => ({
	id,
	name: id,
	role,
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

/** A public room with Luna and Sol in it, its game as the test says, Luna seated or watching. */
function room({
	game = null,
	isPublic = true,
	watching = false,
	extra = {},
}: {
	game?: GameState | null;
	isPublic?: boolean;
	watching?: boolean;
	extra?: Partial<RoomSnapshot>;
} = {}): RoomSnapshot {
	const view: RoomView = {
		id: PUBLIC.roomId,
		code: PUBLIC.code,
		seq: 1,
		step: 0,
		hostId: isPublic ? null : SOL,
		...(isPublic ? { public: true as const } : {}),
		players: [player(LUNA, watching ? 'spectator' : 'player'), player(SOL)],
		contentLocale: 'es',
		selectedGame: null,
		game,
		lastResult: RESULT,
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
		/** The next game, then its podium. */
		playAgain() {
			set(PLAYING_AGAIN);
			set(AT_PODIUM);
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
		storage: storage.storage,
		now: () => time,
	});
	const seen: boolean[] = [];
	family.subscribe((shown) => seen.push(shown));
	const stay = fakeStay();
	rooms.enter(stay.connection);
	return {
		rooms,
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

describe('atPodium', () => {
	it('is a public room’s game at its podium, the player seated in it', () => {
		expect(atPodium(room({ game: PODIUM }))).toBe(true);
	});

	it('is never in a room that isn’t public', () => {
		expect(atPodium(room({ game: PODIUM, isPublic: false }))).toBe(false);
	});

	it('is never in the lobby, nor while a game runs short of its podium', () => {
		expect(atPodium(room())).toBe(false);
		expect(atPodium(room({ game: PLAYING }))).toBe(false);
	});

	it('is never for one who only watches, nor from the room’s audience', () => {
		expect(atPodium(room({ game: PODIUM, watching: true }))).toBe(false);
		expect(atPodium(room({ game: PODIUM, extra: { audience: { points: 0 } } }))).toBe(false);
	});
});

describe('the card that invites the family', () => {
	it('shows with the player’s own room, asked for as the podium comes while they stay', async () => {
		const { family, rooms, stay } = setUp();
		expect(rooms.looks()).toBe(0);
		stay.set(AT_PODIUM);
		expect(rooms.looks()).toBe(1);
		expect(family.state).toBe(false);
		await settle();
		expect(family.state).toBe(true);
		expect(rooms.moves).toEqual([]);
	});

	it('asks once for a podium, however often the room tells it, and stays while it reconnects', async () => {
		const { family, rooms, stay } = setUp();
		stay.set(AT_PODIUM);
		await settle();
		stay.set({ phase: 'in', room: room({ game: { ...PODIUM, deadline: 9_000 } }) });
		stay.set({ phase: 'reconnecting', room: room({ game: PODIUM }) });
		await settle();
		expect(family.state).toBe(true);
		expect(rooms.looks()).toBe(1);
	});

	it('goes with the podium as the room goes back to its lobby, never showing there', async () => {
		const { family, stay } = setUp();
		stay.set(AT_PODIUM);
		await settle();
		stay.set(IN_LOBBY);
		expect(family.state).toBe(false);

		const later = setUp();
		later.stay.set(AT_PODIUM);
		later.stay.set(IN_LOBBY);
		await settle();
		expect(later.family.state).toBe(false);
		expect(later.seen).toEqual([false]);
	});

	it('goes as the room plays the same game again from its podium, and shows nothing for a room still on its way then', async () => {
		const { family, stay } = setUp();
		stay.set(AT_PODIUM);
		await settle();
		stay.set(PLAYING_AGAIN);
		expect(family.state).toBe(false);

		const later = setUp();
		later.stay.set(AT_PODIUM);
		later.stay.set(PLAYING_AGAIN);
		await settle();
		expect(later.family.state).toBe(false);
	});

	it('goes as the stay ends, and shows nothing for a room still on its way then', async () => {
		const { family, rooms, stay } = setUp();
		stay.set(AT_PODIUM);
		await settle();
		rooms.leave();
		expect(family.state).toBe(false);

		const later = setUp();
		later.stay.set(AT_PODIUM);
		later.rooms.leave();
		await settle();
		expect(later.family.state).toBe(false);
	});

	it('shows once a day on the device, its close or its use counting as that day’s', async () => {
		const { family, rooms, stay, storage, nextDay } = setUp();
		stay.set(AT_PODIUM);
		await settle();
		expect(storage.saved.get(FAMILY_SHOWN_KEY)).toBe('2026-12-24');
		family.close();
		expect(family.state).toBe(false);
		stay.playAgain();
		await settle();
		expect(family.state).toBe(false);
		expect(rooms.looks()).toBe(1);
		nextDay();
		stay.playAgain();
		await settle();
		expect(family.state).toBe(true);
		expect(storage.saved.get(FAMILY_SHOWN_KEY)).toBe('2026-12-25');
	});

	it('counts another page’s show on the same device', async () => {
		const storage = fakeStorage();
		const first = setUp({ storage });
		first.stay.set(AT_PODIUM);
		await settle();
		const second = setUp({ storage });
		second.stay.set(AT_PODIUM);
		await settle();
		expect(second.family.state).toBe(false);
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
			stay.set(AT_PODIUM);
			await settle();
			expect(family.state).toBe(true);
			family.close();
			stay.playAgain();
			await settle();
			expect(family.state).toBe(false);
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
			stay.set(AT_PODIUM);
			await settle();
			expect(family.state).toBe(false);
			expect(storage.saved.has(FAMILY_SHOWN_KEY)).toBe(false);
			refused = false;
			stay.playAgain();
			await settle();
			expect(family.state).toBe(true);
			expect(rooms.looks()).toBe(2);
		},
	);

	it('never shows where home is the Activity’s room, nor where the platform can’t invite', async () => {
		for (const options of [{ home: 'activity' }, { invites: false }] as const) {
			const { family, rooms, stay } = setUp(options);
			stay.set(AT_PODIUM);
			await settle();
			expect(family.state).toBe(false);
			expect(rooms.looks()).toBe(0);
		}
	});

	it('never shows at the podium of a game the player only watches, nor in a room that isn’t public', async () => {
		const { family, rooms, stay } = setUp();
		stay.set({ phase: 'in', room: room({ game: PODIUM, watching: true }) });
		const other = setUp();
		other.stay.set({ phase: 'in', room: room({ game: PODIUM, isPublic: false }) });
		await settle();
		expect(family.state).toBe(false);
		expect(other.family.state).toBe(false);
		expect(rooms.looks() + other.rooms.looks()).toBe(0);
	});

	it('invites to the own room straight from the press, then takes the player there, in the plaza', async () => {
		const { family, rooms, stay, invited, notes, order, shared } = setUp();
		stay.set(AT_PODIUM);
		await settle();
		family.go();
		expect(invited).toEqual([MINE.code]);
		expect(order).toEqual(['invite', 'back']);
		expect(notes).toEqual([[MINE.code, shared]]);
		expect(rooms.moves).toEqual([[MINE, 'mine']]);
		expect(family.state).toBe(false);
	});

	it('does nothing on a press where the card doesn’t show', async () => {
		const { family, rooms, invited, stay } = setUp();
		family.go();
		stay.set(AT_PODIUM);
		await settle();
		family.close();
		family.go();
		expect(invited).toEqual([]);
		expect(rooms.moves).toEqual([]);
	});
});
