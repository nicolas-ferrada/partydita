import type { RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type { GameState, RoomPlayer, RoomRef, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createStore } from '../gameHost/store';
import { createMenu } from '../menu';
import type { Found, Home, Rooms, RoomsState, Way } from '../rooms';
import { followDailyEnd } from './dailyEnd';
import { statusAfter, type DailyCard } from './dailyStatus';
import { HALFWAY, RESULT } from './fixtures';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const BOT = 'p-b07';
const HOME: RoomRef = { roomId: 'a1b2'.repeat(16), code: 'HOME' };
const PUBLIC: RoomRef = { roomId: 'd9e8'.repeat(16), code: 'PUBL' };
const OTHER: RoomRef = { roomId: 'f0e1'.repeat(16), code: 'KMRT' };
const GAME: GameState = { id: 'quiz', phase: 'question', deadline: null, view: {} };
const FINISHED: DailyCard = { kind: 'today', status: statusAfter(RESULT) };

const player = (id: string, platform = 'web'): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform,
	avatar: null,
	character: null,
	level: 1,
});

/** Luna's room, with whoever else `players` and `online` say, and as many watching as `watching`. */
function room({
	players = [player(LUNA)],
	online = [LUNA],
	game = null,
	watching = 0,
	extra = {},
}: {
	players?: RoomPlayer[];
	online?: string[];
	game?: GameState | null;
	watching?: number;
	extra?: Partial<RoomSnapshot>;
} = {}): RoomSnapshot {
	const view: RoomView = {
		id: HOME.roomId,
		code: HOME.code,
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
			count: watching,
			hands: [],
			seats: 0,
			hostPicks: false,
		},
	};
	return { you: LUNA, seq: 1, view, private: null, online, ...extra };
}

const ALONE: RoomConnectionState = { phase: 'in', room: room() };
const WITH_SOL: RoomConnectionState = {
	phase: 'in',
	room: room({ players: [player(LUNA), player(SOL)], online: [LUNA, SOL] }),
};

/** A stay whose connection tells what the test sets, as a real one does on every change. */
function fakeStay(state: RoomConnectionState) {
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

/** The player's way into rooms, home being `home`, a public room found as `found` says. */
function fakeRooms(home: Home, found: () => Promise<Found>) {
	let state: RoomsState = { kind: 'finding', way: home };
	const runs = new Set<(state: RoomsState) => void>();
	const moves: [RoomRef, string | undefined][] = [];
	let looks = 0;
	const tell = (next: RoomsState) => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	const rooms: Pick<Rooms, 'subscribe' | 'state' | 'home' | 'findPublic' | 'move'> = {
		subscribe(run) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		get state() {
			return state;
		},
		home,
		findPublic: () => {
			looks += 1;
			return found();
		},
		move: (to, way) => {
			moves.push([to, way]);
		},
	};
	const refs: Record<Way, RoomRef> = { mine: HOME, activity: HOME, public: PUBLIC, code: OTHER };
	return {
		rooms,
		moves,
		looks: () => looks,
		enter: (connection: RoomConnection, way: Way) =>
			tell({ kind: 'room', room: refs[way], way, connection }),
		leave: () => tell({ kind: 'finding', way: home }),
	};
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * The Daily Trivia's screen open over the player's stay, as the page opened it by itself, unless
 * told: at home, on the web unless told, Luna alone in the room, today's play not yet finished.
 */
function setUp({
	home = 'mine',
	way = home,
	state = ALONE,
	opened = true,
	startsPublic = true,
	found = () => Promise.resolve({ room: PUBLIC }),
}: {
	home?: Home;
	way?: Way;
	state?: RoomConnectionState;
	opened?: boolean;
	startsPublic?: boolean;
	found?: () => Promise<Found>;
} = {}) {
	const rooms = fakeRooms(home, found);
	const screen = createMenu();
	const status = createStore<DailyCard>({ kind: 'today', status: HALFWAY });
	let shown = 0;
	let publicStart = startsPublic;
	followDailyEnd({
		rooms: rooms.rooms,
		screen,
		status,
		opened: () => opened,
		startsPublic: () => publicStart,
		offer: { showNow: () => (shown += 1) },
	});
	const stay = fakeStay(state);
	rooms.enter(stay.connection, way);
	screen.setOpen(true);
	return {
		rooms,
		screen,
		stay,
		shown: () => shown,
		/** The player turns streamer mode on. */
		stream() {
			publicStart = false;
		},
		/** Today's play finishes, and the player closes the screen. */
		finish() {
			status.set(FINISHED);
			screen.setOpen(false);
		},
	};
}

describe('the end of the Daily Trivia the page opened, on the web', () => {
	it('takes a player who finished it alone in their own room to a public room', async () => {
		const { finish, rooms } = setUp();
		finish();
		await settle();
		expect(rooms.looks()).toBe(1);
		expect(rooms.moves).toEqual([[PUBLIC, 'public']]);
	});

	it('counts the room’s bots and those away as nobody', async () => {
		const players = [player(LUNA), player(BOT, 'bot'), player(SOL)];
		const { finish, rooms } = setUp({
			state: { phase: 'in', room: room({ players, online: [LUNA, BOT] }) },
		});
		finish();
		await settle();
		expect(rooms.moves).toEqual([[PUBLIC, 'public']]);
	});

	it('leaves the player where someone else is in the room, or in its audience', async () => {
		const watched: RoomConnectionState = { phase: 'in', room: room({ watching: 1 }) };
		for (const state of [WITH_SOL, watched]) {
			const { finish, rooms } = setUp({ state });
			finish();
			await settle();
			expect(rooms.looks()).toBe(0);
			expect(rooms.moves).toEqual([]);
		}
	});

	it('never moves a player watching from the room’s audience', async () => {
		// The player alone in it, no member left in the room.
		const watching = room({
			players: [],
			online: [],
			watching: 1,
			extra: { audience: { points: 0 } },
		});
		const { finish, rooms } = setUp({ state: { phase: 'in', room: watching } });
		finish();
		await settle();
		expect(rooms.looks()).toBe(0);
	});

	it('leaves a player who came by a link or a code where they are', async () => {
		const { finish, rooms } = setUp({ way: 'code' });
		finish();
		await settle();
		expect(rooms.looks()).toBe(0);
	});

	it('leaves a streamer at home, as the start does', async () => {
		const { finish, rooms } = setUp({ startsPublic: false });
		finish();
		await settle();
		expect(rooms.looks()).toBe(0);
	});

	it('does nothing after a Daily Trivia the player opened themselves', async () => {
		const { finish, rooms } = setUp({ opened: false });
		finish();
		await settle();
		expect(rooms.looks()).toBe(0);
	});

	it('waits for a close with today’s play finished, as after one left halfway', async () => {
		const { finish, rooms, screen } = setUp();
		screen.setOpen(false);
		await settle();
		expect(rooms.looks()).toBe(0);
		screen.setOpen(true);
		finish();
		await settle();
		expect(rooms.moves).toEqual([[PUBLIC, 'public']]);
	});

	it('never moves a player from a game: one starting closes the screen', async () => {
		const { finish, rooms, stay } = setUp();
		stay.set({ phase: 'in', room: room({ game: GAME }) });
		finish();
		await settle();
		expect(rooms.looks()).toBe(0);
	});

	it('decides once per page: a later close leaves the player where they are', async () => {
		const { finish, rooms, screen, stay } = setUp({ state: WITH_SOL });
		finish();
		stay.set(ALONE);
		screen.setOpen(true);
		screen.setOpen(false);
		await settle();
		expect(rooms.looks()).toBe(0);
	});

	it('looks only once, so that Leave from the public room keeps the player at home', async () => {
		const { finish, rooms, screen } = setUp();
		finish();
		await settle();
		rooms.leave();
		rooms.enter(fakeStay(ALONE).connection, 'mine');
		screen.setOpen(true);
		screen.setOpen(false);
		await settle();
		expect(rooms.looks()).toBe(1);
	});

	it('stays where it is, saying nothing, where no public room comes', async () => {
		for (const answer of [{ failure: 'room.serversFull' }, { maintenance: true }] as Found[]) {
			const { finish, rooms } = setUp({ found: () => Promise.resolve(answer) });
			finish();
			await settle();
			expect(rooms.looks()).toBe(1);
			expect(rooms.moves).toEqual([]);
		}
	});

	it('drops the room found where someone came in, or a game started, while it looked', async () => {
		for (const next of [WITH_SOL, { phase: 'in', room: room({ game: GAME }) }] as const) {
			let answer: (found: Found) => void = () => {};
			const { finish, rooms, stay } = setUp({
				found: () =>
					new Promise((resolve) => {
						answer = resolve;
					}),
			});
			finish();
			stay.set(next);
			answer({ room: PUBLIC });
			await settle();
			expect(rooms.moves).toEqual([]);
		}
	});

	it('drops the room found where the player turned streamer mode on while it looked', async () => {
		let answer: (found: Found) => void = () => {};
		const { finish, rooms, stream } = setUp({
			found: () =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		});
		finish();
		stream();
		answer({ room: PUBLIC });
		await settle();
		expect(rooms.looks()).toBe(1);
		expect(rooms.moves).toEqual([]);
	});

	it('drops the room found where the player went elsewhere while it looked', async () => {
		let answer: (found: Found) => void = () => {};
		const { finish, rooms } = setUp({
			found: () =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		});
		finish();
		rooms.enter(fakeStay(ALONE).connection, 'code');
		answer({ room: PUBLIC });
		await settle();
		expect(rooms.moves).toEqual([]);
	});
});

describe('the end of the Daily Trivia the page opened, inside an Activity', () => {
	it('shows the offer of a public room at once, and moves nobody', async () => {
		const { finish, rooms, shown } = setUp({ home: 'activity' });
		finish();
		await settle();
		expect(shown()).toBe(1);
		expect(rooms.looks()).toBe(0);
		expect(rooms.moves).toEqual([]);
	});

	it('leaves whether the player is alone to the offer’s own rule, which counts the Activity too', () => {
		const { finish, shown } = setUp({ home: 'activity', state: WITH_SOL });
		finish();
		expect(shown()).toBe(1);
	});

	it('shows nothing outside the Activity’s room, or after a play the page didn’t open', () => {
		const away = setUp({ home: 'activity', way: 'public' });
		away.finish();
		expect(away.shown()).toBe(0);
		const own = setUp({ home: 'activity', opened: false });
		own.finish();
		expect(own.shown()).toBe(0);
	});

	it('waits for a close with today’s play finished, and asks once per page', () => {
		const { finish, screen, shown } = setUp({ home: 'activity' });
		screen.setOpen(false);
		expect(shown()).toBe(0);
		screen.setOpen(true);
		finish();
		screen.setOpen(true);
		screen.setOpen(false);
		expect(shown()).toBe(1);
	});
});
