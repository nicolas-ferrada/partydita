import type {
	InviteOutcome,
	RoomConnection,
	RoomConnectionState,
	RoomSnapshot,
} from '@partydita/core';
import {
	GAME_OVER_PHASE,
	type GameState,
	type RoomPlayer,
	type RoomRef,
	type RoomView,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createPublicInvite, gameRunning, lobbyInvite } from './publicInvite';
import type { Found, Home, Rooms, RoomsState, Way } from './rooms';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const PUBLIC: RoomRef = { roomId: 'd9e8'.repeat(16), code: 'PUBL' };
const MINE: RoomRef = { roomId: 'b7d2'.repeat(16), code: 'HOME' };
const LATER: RoomRef = { roomId: 'c4a1'.repeat(16), code: 'NEWR' };
const PLAYING: GameState = { id: 'shuffle', phase: 'round', deadline: null, view: {} };
const PODIUM: GameState = { id: 'shuffle', phase: GAME_OVER_PHASE, deadline: null, view: {} };

const player = (id: string): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

/** A room with Luna and Sol in it, public unless the test says, its game as the test says. */
function room({
	game = null,
	isPublic = true,
	extra = {},
}: { game?: GameState | null; isPublic?: boolean; extra?: Partial<RoomSnapshot> } = {}) {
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
	const snapshot: RoomSnapshot = {
		you: LUNA,
		seq: 1,
		view,
		private: null,
		online: [LUNA, SOL],
		...extra,
	};
	return snapshot;
}

const IN_LOBBY: RoomConnectionState = { phase: 'in', room: room() };
const MID_GAME: RoomConnectionState = { phase: 'in', room: room({ game: PLAYING }) };
const AT_PODIUM: RoomConnectionState = { phase: 'in', room: room({ game: PODIUM }) };

/** A stay whose connection tells what the test sets, as a real one does on every change. */
function fakeStay(state: RoomConnectionState = { phase: 'connecting' }) {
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

/** The player's way into rooms, whose own room the test answers, and the stays it moves them to. */
function fakeRooms(home: Home, found: () => Promise<Found>) {
	let state: RoomsState = { kind: 'finding', way: 'public' };
	const runs = new Set<(state: RoomsState) => void>();
	const moves: [RoomRef, string | undefined][] = [];
	let looks = 0;
	const tell = (next: RoomsState) => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	const rooms: Pick<Rooms, 'subscribe' | 'state' | 'home' | 'findMine' | 'move'> = {
		subscribe(run) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		get state() {
			return state;
		},
		home,
		findMine: () => {
			looks += 1;
			return found();
		},
		move: (to, way) => {
			moves.push([to, way]);
			tell({ kind: 'room', room: to, way: way ?? 'code', connection: fakeStay().connection });
		},
	};
	return {
		rooms,
		moves,
		looks: () => looks,
		enter: (connection: RoomConnection, way: Way = 'public', at: RoomRef = PUBLIC) =>
			tell({ kind: 'room', room: at, way, connection }),
	};
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

interface SetUp {
	readonly home?: Home;
	readonly invites?: boolean;
	readonly found?: () => Promise<Found>;
}

/** Luna's Invite, as she comes into a public room by its way in. */
function setUp({
	home = 'mine',
	invites = true,
	found = () => Promise.resolve({ room: MINE }),
}: SetUp = {}) {
	const rooms = fakeRooms(home, found);
	const invited: string[] = [];
	const notes: [string, Promise<InviteOutcome>][] = [];
	const order: string[] = [];
	const shared = Promise.resolve<InviteOutcome>('copied');
	const invite = createPublicInvite({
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
		onGo: () => order.push('go'),
	});
	const stay = fakeStay();
	rooms.enter(stay.connection);
	return { rooms, invited, notes, order, shared, invite, stay };
}

describe('gameRunning', () => {
	it('is a game short of its podium', () => {
		expect(gameRunning(room({ game: PLAYING }))).toBe(true);
	});

	it('is never in the lobby, nor at the podium', () => {
		expect(gameRunning(room())).toBe(false);
		expect(gameRunning(room({ game: PODIUM }))).toBe(false);
	});
});

describe('Invite from a public room', () => {
	it('asks for the player’s own room as the public room first has them, waiting meanwhile', async () => {
		const { invite, rooms } = setUp();
		expect(rooms.looks()).toBe(1);
		expect(invite.state).toEqual({ kind: 'coming' });
		await settle();
		expect(invite.state).toEqual({ kind: 'mine', room: MINE });
	});

	it('asks once per stay, however often the room tells it', async () => {
		const { rooms, stay } = setUp();
		stay.set(IN_LOBBY);
		stay.set(MID_GAME);
		stay.set(IN_LOBBY);
		await settle();
		expect(rooms.looks()).toBe(1);
	});

	it('invites to the own room straight from the press, then takes the player there from the plaza', async () => {
		const { invite, rooms, stay, invited, notes, order, shared } = setUp();
		stay.set(IN_LOBBY);
		await settle();
		invite.go();
		expect(invited).toEqual([MINE.code]);
		expect(order).toEqual(['invite', 'go', 'back']);
		expect(notes).toEqual([[MINE.code, shared]]);
		expect(rooms.moves).toEqual([[MINE, 'mine']]);
		expect(invite.state).toEqual({ kind: 'here' });
	});

	it('moves at once from a game’s podium, which is its end', async () => {
		const { invite, rooms, stay } = setUp();
		stay.set(AT_PODIUM);
		await settle();
		invite.go();
		expect(rooms.moves).toEqual([[MINE, 'mine']]);
	});

	it('shares at once with a game running, and moves only once it ends', async () => {
		const { invite, rooms, stay, invited, order } = setUp();
		stay.set(MID_GAME);
		await settle();
		invite.go();
		expect(invited).toEqual([MINE.code]);
		expect(order).toEqual(['invite', 'go']);
		expect(rooms.moves).toEqual([]);
		expect(invite.state).toEqual({ kind: 'mine', room: MINE, after: true });
		stay.set({ phase: 'reconnecting', room: room({ game: PLAYING }) });
		stay.set(MID_GAME);
		expect(rooms.moves).toEqual([]);
		stay.set(AT_PODIUM);
		expect(order).toEqual(['invite', 'go', 'back']);
		expect(rooms.moves).toEqual([[MINE, 'mine']]);
	});

	it('moves once the room is back in its lobby, where a game ends with no podium', async () => {
		const { invite, rooms, stay } = setUp();
		stay.set(MID_GAME);
		await settle();
		invite.go();
		stay.set(IN_LOBBY);
		expect(rooms.moves).toEqual([[MINE, 'mine']]);
	});

	it('shares the same room again on a second press while the move waits', async () => {
		const { invite, rooms, stay, invited } = setUp();
		stay.set(MID_GAME);
		await settle();
		invite.go();
		invite.refresh();
		await settle();
		invite.go();
		expect(invited).toEqual([MINE.code, MINE.code]);
		expect(rooms.looks()).toBe(1);
		expect(rooms.moves).toEqual([]);
	});

	it('keeps the move to the room shared when an ask on its way answers after the press', async () => {
		let answer: RoomRef = MINE;
		let answers: ((found: Found) => void)[] = [];
		const { invite, rooms, stay, invited } = setUp({
			found: () => new Promise((resolve) => answers.push(resolve)),
		});
		stay.set(MID_GAME);
		for (const resolve of answers) resolve({ room: answer });
		answers = [];
		await settle();
		answer = LATER;
		invite.refresh();
		await settle();
		invite.go();
		for (const resolve of answers) resolve({ room: answer });
		await settle();
		expect(invited).toEqual([MINE.code]);
		expect(invite.state).toEqual({ kind: 'mine', room: MINE, after: true });
		stay.set(AT_PODIUM);
		expect(rooms.moves).toEqual([[MINE, 'mine']]);
	});

	it('drops a waiting move as the stay ends some other way', async () => {
		const { invite, rooms, stay } = setUp();
		stay.set(MID_GAME);
		await settle();
		invite.go();
		const other = fakeStay(IN_LOBBY);
		rooms.enter(other.connection, 'code', LATER);
		stay.set(IN_LOBBY);
		expect(rooms.moves).toEqual([]);
	});

	it('asks again as Invite comes back within reach, keeping the room found meanwhile', async () => {
		let answer: RoomRef = MINE;
		const { invite, rooms, stay } = setUp({ found: () => Promise.resolve({ room: answer }) });
		stay.set(IN_LOBBY);
		await settle();
		answer = LATER;
		invite.refresh();
		await settle();
		expect(rooms.looks()).toBe(2);
		expect(invite.state).toEqual({ kind: 'mine', room: LATER });
	});

	it('asks nothing again for a room the player is leaving', async () => {
		const { invite, rooms, stay } = setUp();
		stay.set(IN_LOBBY);
		await settle();
		invite.go();
		invite.refresh();
		await settle();
		expect(rooms.looks()).toBe(1);
	});

	it.each([
		{ answer: { failure: 'room.tooManyRooms' } as const },
		{ answer: { failure: 'failure.offline' } as const },
		{ answer: { maintenance: true } as const },
	])(
		'invites to the room the player is in where the own room doesn’t come ($answer), until the next ask',
		async ({ answer }) => {
			let refused = true;
			const { invite, rooms, stay } = setUp({
				found: () => Promise.resolve(refused ? answer : { room: MINE }),
			});
			stay.set(IN_LOBBY);
			await settle();
			expect(invite.state).toEqual({ kind: 'here' });
			invite.go();
			expect(rooms.moves).toEqual([]);
			refused = false;
			invite.refresh();
			await settle();
			expect(invite.state).toEqual({ kind: 'mine', room: MINE });
		},
	);

	it('goes to the own room only from a public room, by its view once it comes', async () => {
		const { invite, rooms } = setUp();
		const linked = fakeStay();
		rooms.enter(linked.connection, 'code');
		expect(invite.state).toEqual({ kind: 'here' });
		linked.set({ phase: 'in', room: room({ isPublic: false }) });
		invite.refresh();
		await settle();
		expect(invite.state).toEqual({ kind: 'here' });
		// A reload comes back to a public room by its code: its view says it's public.
		const reloaded = fakeStay();
		rooms.enter(reloaded.connection, 'code');
		reloaded.set(IN_LOBBY);
		await settle();
		expect(invite.state).toEqual({ kind: 'mine', room: MINE });
	});

	it('invites where the player is from the public room’s audience', async () => {
		const { invite, stay } = setUp();
		await settle();
		stay.set({ phase: 'in', room: room({ extra: { audience: { points: 0 } } }) });
		expect(invite.state).toEqual({ kind: 'here' });
	});

	it('never goes to an own room inside an Activity, nor where the platform can’t invite', async () => {
		for (const options of [{ home: 'activity' }, { invites: false }] as const) {
			const { invite, rooms, stay } = setUp(options);
			stay.set(MID_GAME);
			invite.refresh();
			await settle();
			invite.go();
			expect(invite.state).toEqual({ kind: 'here' });
			expect(rooms.looks()).toBe(0);
			expect(rooms.moves).toEqual([]);
		}
	});
});

describe('a game’s lobby’s (+)', () => {
	/** The lobby's (+), its invite to the room the player is in saying `words`. */
	function lobbyOf(invite: ReturnType<typeof setUp>['invite']) {
		const here: string[] = [];
		const press = lobbyInvite(invite, () => {
			here.push('here');
			return Promise.resolve('words');
		});
		return { press, here };
	}

	it('invites to the own room from a public room’s lobby, takes the player there, and says nothing in the lobby', async () => {
		const { invite, rooms, stay, invited, notes, order, shared } = setUp();
		stay.set(IN_LOBBY);
		await settle();
		const lobby = lobbyOf(invite);
		const said = lobby.press();
		expect(invited).toEqual([MINE.code]);
		expect(order).toEqual(['invite', 'go', 'back']);
		// The plaza's note, in the own room.
		expect(notes).toEqual([[MINE.code, shared]]);
		expect(rooms.moves).toEqual([[MINE, 'mine']]);
		expect(lobby.here).toEqual([]);
		expect(await said).toBe('');
	});

	it('shares at once with a game running, and moves only once it ends, as Invite does', async () => {
		const { invite, rooms, stay, invited } = setUp();
		stay.set(MID_GAME);
		await settle();
		void lobbyOf(invite).press();
		expect(invited).toEqual([MINE.code]);
		expect(rooms.moves).toEqual([]);
		stay.set(AT_PODIUM);
		expect(rooms.moves).toEqual([[MINE, 'mine']]);
	});

	it('waits for the own room while it’s on its way, then goes there', async () => {
		let answer: (found: Found) => void = () => {};
		const { invite, rooms, stay, invited } = setUp({
			found: () => new Promise((resolve) => (answer = resolve)),
		});
		stay.set(IN_LOBBY);
		expect(invite.state).toEqual({ kind: 'coming' });
		const lobby = lobbyOf(invite);
		const said = lobby.press();
		await settle();
		expect(invited).toEqual([]);
		answer({ room: MINE });
		expect(await said).toBe('');
		expect(invited).toEqual([MINE.code]);
		expect(rooms.moves).toEqual([[MINE, 'mine']]);
		expect(lobby.here).toEqual([]);
	});

	it('invites to the room the player is in where the own room doesn’t come, saying how in the lobby', async () => {
		const { invite, rooms, stay, invited } = setUp({
			found: () => Promise.resolve({ failure: 'failure.offline' }),
		});
		stay.set(IN_LOBBY);
		const lobby = lobbyOf(invite);
		const said = lobby.press();
		expect(await said).toBe('words');
		expect(lobby.here).toEqual(['here']);
		expect(invited).toEqual([]);
		expect(rooms.moves).toEqual([]);
	});

	it('invites to the room the player is in out of a public room and inside an Activity', async () => {
		for (const options of [{}, { home: 'activity' }] as const) {
			const { invite, rooms } = setUp(options);
			const linked = fakeStay({ phase: 'in', room: room({ isPublic: false }) });
			rooms.enter(linked.connection, 'code');
			await settle();
			const lobby = lobbyOf(invite);
			expect(await lobby.press()).toBe('words');
			expect(lobby.here).toEqual(['here']);
			expect(rooms.moves).toEqual([]);
		}
	});
});
