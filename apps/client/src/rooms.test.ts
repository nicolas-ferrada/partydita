import {
	createApiClient,
	createRoomConnection,
	createSession,
	UNAVAILABLE,
	type Fetch,
	type Platform,
	type RoomSnapshot,
	type Session,
	type SessionStore,
	type Timers,
} from '@partydita/core';
import {
	CLOSE_CODES,
	CONSENT_VERSION,
	NORMAL_CLOSE,
	RECONNECT_BACKOFF,
	roomSocketPath,
	signInAsGuest,
	SOCKET_ERROR_CODES,
	type CloseCode,
	type LoginReturn,
	type RoomRef,
	type RoomView,
	type SocketErrorCode,
	type Welcome,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { SignInState } from './activitySignIn';
import { audienceMemory } from './audienceMemory';
import { leaveBehind } from './leaveBehind';
import type { Step } from './maintenance';
import { createReadyToPlay } from './readyToPlay';
import {
	addressedRoom,
	createRooms,
	leaveGoesSomewhere,
	othersHere,
	stayEnd,
	type KeptRoom,
	type Rooms,
	type RoomsState,
	type StayOutcome,
} from './rooms';
import { createWebSignIn } from './webSignIn';

const NOW = Date.UTC(2026, 10, 8, 12);
const HOUR = 60 * 60;
const LUNA = 'p-5b0f3c2e';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
/** The player's own room, as the server gives it back. */
const MINE: RoomRef = { roomId: 'b7d2'.repeat(16), code: 'HOME' };
/** A new own room, as the server makes once the last one stopped being the player's. */
const NEW_MINE: RoomRef = { roomId: 'e5f6'.repeat(16), code: 'ANEW' };
/** The Activity's room, where a link brought the player to another. */
const CALL: RoomRef = { roomId: 'c4b1'.repeat(16), code: 'CALL' };
/** A public room, as the server picks one for a player who arrives alone. */
const PUBLIC: RoomRef = { roomId: 'd9e8'.repeat(16), code: 'PUBL' };
const INSTANCE = 'i-1234567890-gc-123-456';

const ROOMS = '/api/rooms';
const BY_CODE = `/api/rooms/by-code/${ROOM.code}`;
const ACTIVITY = '/api/rooms/discord';
const isTicket = (path: string) => /^\/api\/rooms\/[^/]+\/ticket$/.test(path);
const GUEST = '/api/auth/guest';
const HANDOFF = '/api/auth/handoff';
const PENDING = '/api/auth/pending';

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

let issued = 0;

/**
 * A new session token, Luna's unless told whose, unlike any other, carrying the terms unless told
 * otherwise.
 */
function sessionToken(consent = true, who = { id: LUNA, name: 'Luna' }): string {
	issued += 1;
	const claims = {
		aud: 'session',
		sub: who.id,
		name: who.name,
		kind: 'guest',
		...(consent ? { consent: CONSENT_VERSION } : {}),
		exp: NOW / 1000 + 24 * HOUR,
	};
	return `${base64url('{"alg":"HS256"}')}.${base64url(JSON.stringify(claims))}.c2ln${issued}`;
}

const USER = { id: LUNA, name: 'Luna', kind: 'guest', avatar: null, character: null, level: 1 };

interface Answer {
	readonly status: number;
	readonly body?: unknown;
}

const failed = (status: number, error: string): Answer => ({ status, body: { error } });

/**
 * A server that answers each path's calls with the answers queued for it, in order, and otherwise
 * with the player's own room, the room for every other way in, a new ticket, or a new session.
 * 'offline' stands for no connection.
 */
function fakeServer() {
	const calls: { readonly path: string; readonly method: string; readonly body: unknown }[] = [];
	const queues = new Map<string, (Answer | 'offline')[]>();
	let tickets = 0;
	const usual = (path: string): Answer => {
		if (path === ROOMS) return { status: 200, body: MINE };
		if (path === BY_CODE || path === ACTIVITY) return { status: 200, body: ROOM };
		if (isTicket(path)) return { status: 200, body: { ticket: `tkt-${++tickets}` } };
		if (path === GUEST || path === HANDOFF || path === PENDING) {
			return { status: 200, body: { session: sessionToken(), user: USER } };
		}
		return failed(404, 'not_found');
	};
	const fetch: Fetch = async (path, request) => {
		calls.push({
			path,
			method: request.method,
			body: request.body === undefined ? undefined : JSON.parse(request.body),
		});
		const next = queues.get(path)?.shift() ?? usual(path);
		if (next === 'offline') throw new TypeError('Failed to fetch');
		return {
			status: next.status,
			text: async () => (next.body === undefined ? '' : JSON.stringify(next.body)),
		};
	};
	return {
		calls,
		fetch,
		/** Queues answers for `path`'s next calls. */
		answer(path: string, ...answers: (Answer | 'offline')[]) {
			queues.set(path, [...(queues.get(path) ?? []), ...answers]);
		},
		/** The paths called so far, but the tickets, which the connection asks for. */
		waysIn: () => calls.map((call) => call.path).filter((path) => !isTicket(path)),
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
		now: () => now,
		/** Moves the time on, running each timer as its time comes. */
		advance(ms: number) {
			const until = now + ms;
			for (;;) {
				const found = [...due]
					.filter(([, timer]) => timer.at <= until)
					.sort(([, a], [, b]) => a.at - b.at)[0];
				if (!found) break;
				due.delete(found[0]);
				now = found[1].at;
				found[1].run();
			}
			now = until;
		},
	};
}

/** Sockets the test opens and answers as the server would. */
function fakeSockets() {
	const opened: {
		readonly path: string;
		readonly frames: string[];
		closedWith: number | null | undefined;
		open(): void;
		receive(message: object): void;
		/** The server closes it. */
		close(code: number, reason: string): void;
	}[] = [];
	return {
		opened,
		openSocket: (
			path: string,
			events: {
				open(): void;
				message(text: string): void;
				close(code: number, reason: string): void;
			},
		) => {
			const socket = {
				path,
				frames: [] as string[],
				closedWith: undefined as number | null | undefined,
				open: () => events.open(),
				receive: (message: object) => events.message(JSON.stringify(message)),
				close: (code: number, reason: string) => events.close(code, reason),
			};
			opened.push(socket);
			return {
				send: (text: string) => socket.frames.push(text),
				close: (code?: number) => {
					socket.closedWith = code ?? null;
				},
			};
		},
		last() {
			const socket = opened.at(-1);
			if (!socket) throw new Error('No socket was opened');
			return socket;
		},
	};
}

function view(): RoomView {
	return {
		id: ROOM.roomId,
		code: ROOM.code,
		seq: 1,
		step: 0,
		hostId: LUNA,
		players: [
			{
				id: LUNA,
				name: 'Luna',
				role: 'player',
				platform: 'web',
				avatar: null,
				character: null,
				level: 1,
			},
		],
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
}

const WELCOME: Welcome = {
	t: 'welcome',
	you: LUNA,
	seq: 1,
	serverTime: NOW,
	view: view(),
	private: null,
	online: [LUNA],
};

/** A store that tells its subscribers each value it's set to. */
function store<T>(initial: T) {
	let state = initial;
	const runs = new Set<(value: T) => void>();
	return {
		subscribe(run: (value: T) => void) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		get state() {
			return state;
		},
		set(next: T) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

/** Lets the calls on their way settle. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

interface SetUpOptions {
	readonly server?: ReturnType<typeof fakeServer>;
	/** Whether the device keeps a session, and whether it carries the terms. */
	readonly saved?: 'none' | 'consent' | 'noConsent';
	/** The code of the room the page was opened with. */
	readonly linked?: string;
	/** The Activity's instance the platform reports, one it never gets to, or none. */
	readonly activity?: string | 'unreachable';
	/** Where the platform signs the player in by itself, that sign-in. */
	readonly signIn?: ReturnType<typeof store<SignInState>>;
	/** Where a provider's sign-in brought the page back, how it went. */
	readonly back?: LoginReturn;
	/**
	 * The device's storage, where the page keeps the room whose audience the player is in, as the
	 * app does, and whose first socket goes back to it. None keeps nothing.
	 */
	readonly storage?: Platform['storage'];
	/** The room the player was last in, in this tab or on this device, as the page started. */
	readonly last?: KeptRoom;
	/** Whether the start, with no room to go to, asks for a public room: no, unless told. */
	readonly startPublic?: (spend: boolean) => boolean;
}

/**
 * The rooms of a player on a device that keeps `saved`, over a fake server and fake sockets, and
 * everything the test drives them with. They may play as the session and the sign-ins say.
 */
function setUp({
	server = fakeServer(),
	saved = 'consent',
	linked,
	activity,
	signIn,
	back,
	storage,
	last,
	startPublic = () => false,
}: SetUpOptions = {}) {
	const clock = fakeClock();
	const sockets = fakeSockets();
	const memory = storage === undefined ? undefined : audienceMemory(storage);
	let kept = saved === 'none' ? undefined : sessionToken(saved === 'consent');
	const device: SessionStore = {
		savedSession: () => kept,
		saveSession: (token) => {
			kept = token;
			return true;
		},
		forgetSession: () => {
			kept = undefined;
		},
	};
	const session: Session = createSession({
		api: createApiClient(server.fetch),
		identity: { available: true, ...device },
		now: () => NOW,
	});
	const steps: Step[] = [];
	const leftBehind: RoomRef[] = [];
	const connect = (room: RoomRef, ticket?: string) =>
		createRoomConnection({
			room,
			ticket,
			session,
			platform: 'web',
			openSocket: sockets.openSocket,
			timers: clock.timers,
			now: clock.now,
			random: () => 0,
			...(memory === undefined ? {} : { audience: memory.wasIn(room.roomId) }),
		});
	const webSignIn =
		back === undefined
			? undefined
			: createWebSignIn({
					session,
					redirect: { go: () => {}, takeReturn: () => back },
					arrival: { platform: 'web' },
					onMaintenance: (step) => steps.push(step),
				});
	void webSignIn?.start();
	const ready = createReadyToPlay({ session, signIn, webSignIn });
	const rooms = createRooms({
		session,
		ready,
		activityRoom:
			activity === undefined
				? UNAVAILABLE
				: {
						available: true,
						instanceId: () =>
							activity === 'unreachable'
								? Promise.reject(new Error('The SDK never got ready'))
								: Promise.resolve(activity),
					},
		locale: () => 'es',
		linked,
		startPublic,
		last,
		leaveBehind: (room) => {
			leftBehind.push(room);
			return leaveBehind(connect(room), clock.timers);
		},
		connect,
		onMaintenance: (step) => steps.push(step),
	});
	memory?.follow(rooms);
	return { server, clock, sockets, session, webSignIn, rooms, steps, leftBehind };
}

/** The stay the rooms are in, or a failed test. */
function stay(rooms: Rooms) {
	const { state } = rooms;
	if (state.kind !== 'room') throw new Error(`Not in a room but ${state.kind}`);
	return state;
}

/** Opens the stay's socket, as the server would, with its welcome. */
async function welcomed(rooms: Rooms, sockets: ReturnType<typeof fakeSockets>) {
	await settle();
	const socket = sockets.last();
	socket.open();
	socket.receive(WELCOME);
	return { socket, connection: stay(rooms).connection };
}

/** Every state the rooms take from now on, the one they're in first. */
function record(rooms: Rooms): RoomsState[] {
	const seen: RoomsState[] = [];
	rooms.subscribe((state) => seen.push(state));
	return seen;
}

/** How many tickets the connections asked for so far. */
const ticketsOf = (server: ReturnType<typeof fakeServer>) =>
	server.calls.filter((call) => isTicket(call.path)).length;

describe('the player’s own room', () => {
	it('is asked for once the player may play, in their language, and has them once its socket welcomes them', async () => {
		const { rooms, server, sockets } = setUp();
		expect(rooms.home).toBe('mine');
		expect(rooms.state).toEqual({ kind: 'finding', way: 'mine' });
		await settle();
		expect(server.calls[0]).toMatchObject({
			path: ROOMS,
			method: 'POST',
			body: { locale: 'es', mine: true },
		});
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
		const { connection } = await welcomed(rooms, sockets);
		expect(sockets.last().path).toBe(roomSocketPath(MINE.roomId, 'tkt-1', 'web'));
		expect(connection.state).toMatchObject({ phase: 'in', room: { you: LUNA } });
	});

	it('waits for the player to be in, and is asked for once a guest enters', async () => {
		const { rooms, server, session } = setUp({ saved: 'none' });
		expect(rooms.state).toEqual({ kind: 'waiting' });
		expect(server.calls).toEqual([]);
		await session.replaceWith(signInAsGuest('Luna'));
		await settle();
		expect(server.waysIn()).toEqual([GUEST, ROOMS]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
	});

	it('is asked for again in a second tab, which the server answers with the same room', async () => {
		const server = fakeServer();
		const first = setUp({ server });
		const second = setUp({ server });
		await settle();
		expect(server.waysIn()).toEqual([ROOMS, ROOMS]);
		expect(first.rooms.state).toMatchObject({ kind: 'room', room: MINE });
		expect(second.rooms.state).toMatchObject({ kind: 'room', room: MINE });
	});

	it('is in the page’s address once the player is in it, so that a reload comes back to it by its code', async () => {
		const { rooms, sockets } = setUp();
		expect(addressedRoom(rooms.state)).toBeUndefined();
		await welcomed(rooms, sockets);
		expect(addressedRoom(rooms.state)).toBe(MINE.code);
	});

	it('keeps the player in a room after the start: leaving one, and a stay that ends, both go home', async () => {
		const server = fakeServer();
		// Taken out of their own room, it's theirs no more: the server makes another.
		server.answer(ROOMS, { status: 200, body: MINE }, { status: 200, body: NEW_MINE });
		const { rooms, sockets } = setUp({ server, linked: ROOM.code });
		const seen = record(rooms);
		await welcomed(rooms, sockets);
		rooms.leave();
		const home = await welcomed(rooms, sockets);
		home.socket.close(4010, 'removed');
		await welcomed(rooms, sockets);
		expect(seen.map(({ kind }) => kind)).toEqual([
			'finding',
			'room',
			'finding',
			'room',
			'finding',
			'room',
		]);
		expect(seen.at(-1)).toMatchObject({ room: NEW_MINE, way: 'mine', back: 'room.removed' });
	});
});

describe('a public room, where the player arrives alone', () => {
	const givesPublic = { status: 200, body: PUBLIC };
	const alone = () => true;
	/** The bodies of the calls to `/api/rooms`, in order. */
	const asked = (server: ReturnType<typeof fakeServer>) =>
		server.calls.filter((call) => call.path === ROOMS).map((call) => call.body);

	it('is asked for once the player may play, in their language, and has them once its socket welcomes them', async () => {
		const server = fakeServer();
		server.answer(ROOMS, givesPublic);
		const { rooms, sockets } = setUp({ server, startPublic: alone });
		expect(rooms.state).toEqual({ kind: 'finding', way: 'public' });
		await settle();
		expect(server.calls[0]).toMatchObject({ path: ROOMS, method: 'POST' });
		expect(asked(server)).toEqual([{ public: true, locale: 'es' }]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: PUBLIC, way: 'public' });
		expect(rooms.state).not.toHaveProperty('back');
		const { connection } = await welcomed(rooms, sockets);
		expect(sockets.last().path).toBe(roomSocketPath(PUBLIC.roomId, 'tkt-1', 'web'));
		expect(connection.state.phase).toBe('in');
		expect(addressedRoom(rooms.state)).toBe(PUBLIC.code);
	});

	it('is the start only as it runs: whatever keeps it from being one by then starts at home', async () => {
		let starts = true;
		const { rooms, server, session } = setUp({ saved: 'none', startPublic: () => starts });
		starts = false;
		await session.replaceWith(signInAsGuest('Luna'));
		await settle();
		expect(asked(server)).toEqual([{ locale: 'es', mine: true }]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
	});

	it('is never asked for inside an Activity, which keeps its call’s room', async () => {
		const { rooms, server } = setUp({ activity: INSTANCE, startPublic: alone });
		await settle();
		expect(server.waysIn()).toEqual([ACTIVITY]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: ROOM, way: 'activity' });
	});

	it('is never asked for where the page was opened with a room’s link, which wins', async () => {
		const { rooms, server } = setUp({ linked: ROOM.code, startPublic: alone });
		await settle();
		expect(server.waysIn()).toEqual([BY_CODE]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: ROOM, way: 'code' });
	});

	it.each([
		{ answer: failed(429, 'too_many_rooms'), why: 'too many public rooms asked for' },
		{ answer: failed(503, 'servers_full'), why: 'no room for a new one' },
		{ answer: failed(400, 'bad_room'), why: 'a room to skip off its shape' },
		{ answer: failed(429, 'too_many_requests'), why: 'too many requests' },
		{ answer: failed(500, 'internal'), why: 'a server error' },
		{ answer: 'offline', why: 'no connection' },
	] as const)(
		'refused for $why, takes the player to their own room without a word',
		async ({ answer }) => {
			const server = fakeServer();
			server.answer(ROOMS, answer);
			const { rooms } = setUp({ server, startPublic: alone });
			const seen = record(rooms);
			await settle();
			expect(asked(server)).toEqual([
				{ public: true, locale: 'es' },
				{ locale: 'es', mine: true },
			]);
			expect(seen.map(({ kind }) => kind)).toEqual(['finding', 'finding', 'room']);
			expect(seen[1]).toEqual({ kind: 'finding', way: 'mine' });
			expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
			expect(rooms.state).not.toHaveProperty('back');
		},
	);

	it('meets the maintenance screen, still on its way under it, whose "Try again" asks for it again', async () => {
		const server = fakeServer();
		server.answer(ROOMS, failed(503, 'maintenance'), givesPublic);
		const { rooms, steps } = setUp({ server, startPublic: alone });
		await settle();
		expect(rooms.state).toEqual({ kind: 'finding', way: 'public' });
		expect(steps).toHaveLength(1);
		await steps[0]?.();
		expect(asked(server)).toEqual([
			{ public: true, locale: 'es' },
			{ public: true, locale: 'es' },
		]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: PUBLIC, way: 'public' });
	});

	it('is the start again after a sign-out and a sign-in on the same page, as the link was once', async () => {
		const server = fakeServer();
		server.answer(ROOMS, givesPublic, givesPublic);
		const { rooms, session, sockets } = setUp({ server, linked: ROOM.code, startPublic: alone });
		await welcomed(rooms, sockets);
		session.logOut();
		expect(rooms.state).toEqual({ kind: 'waiting' });
		await session.replaceWith(signInAsGuest('Luna'));
		await settle();
		expect(server.waysIn()).toEqual([BY_CODE, GUEST, ROOMS]);
		expect(asked(server)).toEqual([{ public: true, locale: 'es' }]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: PUBLIC, way: 'public' });
	});

	it('is left by Leave for the player’s own room, which is never that room', async () => {
		const server = fakeServer();
		server.answer(ROOMS, givesPublic);
		const { rooms, sockets } = setUp({ server, startPublic: alone });
		const { socket } = await welcomed(rooms, sockets);
		rooms.leave();
		expect(sentOn(socket).at(-1)).toEqual({ t: 'act', type: 'room.leave' });
		await welcomed(rooms, sockets);
		expect(asked(server)).toEqual([
			{ public: true, locale: 'es' },
			{ locale: 'es', mine: true },
		]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
		expect(rooms.state).not.toHaveProperty('back');
	});

	describe('brought by the sign-in that lets the player in', () => {
		const BROUGHT = { ...PUBLIC, ticket: 'brought' };
		/** Signs in as a guest whose answer brings `room`, handed to the start as the entry hands it. */
		const signInBringing = async (
			{ rooms, server, session }: ReturnType<typeof setUp>,
			room: object | undefined,
		) => {
			server.answer(GUEST, {
				status: 200,
				body: { session: sessionToken(), user: USER, ...(room === undefined ? {} : { room }) },
			});
			const locale = rooms.publicStart();
			const answer = session.replaceWith(signInAsGuest('Luna', undefined, { publicRoom: locale }));
			rooms.startIn(
				answer.then(
					(result) => result.room,
					() => undefined,
				),
			);
			await answer.catch(() => {});
			await settle();
		};

		it('is taken as the start, its socket opened with the ticket it came with: no other request', async () => {
			const set = setUp({ saved: 'none', startPublic: alone });
			expect(set.rooms.publicStart()).toBe('es');
			await signInBringing(set, BROUGHT);
			expect(set.server.calls.map((call) => call.path)).toEqual([GUEST]);
			expect(set.server.calls[0]?.body).toMatchObject({ room: { public: true, locale: 'es' } });
			expect(set.rooms.state).toMatchObject({ kind: 'room', room: PUBLIC, way: 'public' });
			// Only the room's id and code, as every way in's: never the ticket.
			expect(stay(set.rooms).room).toStrictEqual(PUBLIC);
			const { connection } = await welcomed(set.rooms, set.sockets);
			expect(set.sockets.last().path).toBe(roomSocketPath(PUBLIC.roomId, 'brought', 'web'));
			expect(connection.state.phase).toBe('in');
			expect(ticketsOf(set.server)).toBe(0);
		});

		it('is asked for as before where the answer brought none', async () => {
			const set = setUp({ saved: 'none', startPublic: alone });
			set.server.answer(ROOMS, givesPublic);
			await signInBringing(set, undefined);
			expect(set.server.waysIn()).toEqual([GUEST, ROOMS]);
			expect(asked(set.server)).toEqual([{ public: true, locale: 'es' }]);
			await welcomed(set.rooms, set.sockets);
			expect(set.sockets.last().path).toBe(roomSocketPath(PUBLIC.roomId, 'tkt-1', 'web'));
		});

		it('is dropped where the start goes home by then, and never taken by a later start', async () => {
			let starts = true;
			const set = setUp({ saved: 'none', startPublic: () => starts });
			const locale = set.rooms.publicStart();
			starts = false;
			const answer = set.session.replaceWith(
				signInAsGuest('Luna', undefined, { publicRoom: locale }),
			);
			set.rooms.startIn(Promise.resolve(BROUGHT));
			await answer;
			await settle();
			expect(set.rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
			set.session.logOut();
			starts = true;
			set.server.answer(ROOMS, givesPublic);
			await set.session.replaceWith(signInAsGuest('Luna'));
			await settle();
			expect(asked(set.server)).toEqual([
				{ locale: 'es', mine: true },
				{ public: true, locale: 'es' },
			]);
			expect(set.rooms.state).toMatchObject({ kind: 'room', room: PUBLIC, way: 'public' });
			expect(set.sockets.opened.map((socket) => socket.path)).not.toContain(
				roomSocketPath(PUBLIC.roomId, 'brought', 'web'),
			);
		});

		it('is never asked for after the press with friends, whose choice only the start spends', async () => {
			// As the entry's way with friends keeps its choice: spent by the start alone.
			let chosen = true;
			const spends: boolean[] = [];
			const set = setUp({
				saved: 'none',
				startPublic: (spend) => {
					spends.push(spend);
					if (!chosen) return true;
					if (spend) chosen = false;
					return false;
				},
			});
			expect(set.rooms.publicStart()).toBeUndefined();
			expect(chosen).toBe(true);
			await set.session.replaceWith(signInAsGuest('Luna'));
			await settle();
			expect(spends).toEqual([false, true]);
			expect(chosen).toBe(false);
			expect(asked(set.server)).toEqual([{ locale: 'es', mine: true }]);
			expect(set.rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
		});

		it('is never asked for where the start goes anywhere else, or is on its way already', async () => {
			expect(setUp({ saved: 'none' }).rooms.publicStart()).toBeUndefined();
			expect(
				setUp({ saved: 'none', linked: ROOM.code, startPublic: alone }).rooms.publicStart(),
			).toBeUndefined();
			expect(
				setUp({ saved: 'none', activity: INSTANCE, startPublic: alone }).rooms.publicStart(),
			).toBeUndefined();
			const signedIn = setUp({ startPublic: alone });
			expect(signedIn.rooms.state).toEqual({ kind: 'finding', way: 'public' });
			expect(signedIn.rooms.publicStart()).toBeUndefined();
		});
	});

	it('comes back on a reload by its code, as any room, with no public room asked for', async () => {
		const server = fakeServer();
		const byCode = `/api/rooms/by-code/${PUBLIC.code}`;
		server.answer(byCode, givesPublic);
		const { rooms, sockets, leftBehind } = setUp({
			server,
			linked: PUBLIC.code,
			startPublic: alone,
			last: { room: PUBLIC, player: LUNA },
		});
		await welcomed(rooms, sockets);
		expect(server.waysIn()).toEqual([byCode]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: PUBLIC, way: 'code' });
		expect(leftBehind).toEqual([]);
	});
});

describe('where home can’t come', () => {
	it.each([
		{ status: 429, code: 'too_many_rooms', text: 'room.tooManyRooms' },
		{ status: 503, code: 'servers_full', text: 'room.serversFull' },
		{ status: 500, code: 'internal', text: 'failure.unexpected' },
		{ status: 429, code: 'too_many_requests', text: 'failure.wait' },
	] as const)('answered $code, says $text, in no room', async ({ status, code, text }) => {
		const server = fakeServer();
		server.answer(ROOMS, failed(status, code));
		const { rooms } = setUp({ server });
		await settle();
		expect(rooms.state).toEqual({ kind: 'failed', failure: text });
		expect(addressedRoom(rooms.state)).toBeUndefined();
	});

	it('with no connection, says so', async () => {
		const server = fakeServer();
		server.answer(ROOMS, 'offline');
		const { rooms } = setUp({ server });
		await settle();
		expect(rooms.state).toEqual({ kind: 'failed', failure: 'failure.offline' });
	});

	it('goes home again on "Try again", and never by itself', async () => {
		const server = fakeServer();
		server.answer(ROOMS, failed(503, 'servers_full'), 'offline');
		const { rooms, clock } = setUp({ server });
		await settle();
		clock.advance(24 * HOUR * 1000);
		await settle();
		expect(server.waysIn()).toEqual([ROOMS]);
		const trying = rooms.retry();
		expect(rooms.state).toEqual({ kind: 'finding', way: 'mine' });
		await trying;
		expect(rooms.state).toEqual({ kind: 'failed', failure: 'failure.offline' });
		await rooms.retry();
		expect(server.waysIn()).toEqual([ROOMS, ROOMS, ROOMS]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
	});

	it('takes "Try again" and a typed code only there, one way in at a time', async () => {
		const server = fakeServer();
		server.answer(ROOMS, failed(503, 'servers_full'));
		const { rooms, sockets } = setUp({ server });
		await settle();
		const trying = rooms.retry();
		await Promise.all([rooms.retry(), rooms.join('abcd'), trying]);
		await welcomed(rooms, sockets);
		await rooms.retry();
		await rooms.join('abcd');
		expect(server.waysIn()).toEqual([ROOMS, ROOMS]);
	});

	it('joins a room by the code typed there, in lower case, with spaces around it', async () => {
		const server = fakeServer();
		server.answer(ROOMS, failed(503, 'servers_full'));
		const { rooms, sockets } = setUp({ server });
		await settle();
		const joining = rooms.join(' kmrt ');
		expect(rooms.state).toEqual({ kind: 'finding', way: 'code', code: ROOM.code });
		await joining;
		expect(server.waysIn()).toEqual([ROOMS, BY_CODE]);
		expect(server.calls.find((call) => call.path === BY_CODE)?.method).toBe('GET');
		expect(rooms.state).toMatchObject({ kind: 'room', room: ROOM, way: 'code' });
		const { connection } = await welcomed(rooms, sockets);
		expect(connection.state.phase).toBe('in');
	});

	it('says a typed code isn’t one, without spending a try on it', async () => {
		const server = fakeServer();
		server.answer(ROOMS, failed(503, 'servers_full'));
		const { rooms } = setUp({ server });
		await settle();
		for (const typed of ['', 'kmr', 'kmrt5', 'km rt']) {
			await rooms.join(typed);
			expect(rooms.state).toEqual({ kind: 'failed', failure: 'room.badCode' });
		}
		expect(server.waysIn()).toEqual([ROOMS]);
	});

	it.each([
		{ status: 404, code: 'room_not_found', text: 'room.notFound' },
		{ status: 429, code: 'too_many_attempts', text: 'room.tooManyAttempts' },
		{ status: 429, code: 'too_many_requests', text: 'failure.wait' },
	] as const)(
		'says a typed code answered $code there, and stays: $text',
		async ({ status, code, text }) => {
			const server = fakeServer();
			server.answer(ROOMS, failed(503, 'servers_full'));
			server.answer(BY_CODE, failed(status, code));
			const { rooms } = setUp({ server });
			await settle();
			await rooms.join('kmrt');
			expect(rooms.state).toEqual({ kind: 'failed', failure: text });
			expect(server.waysIn()).toEqual([ROOMS, BY_CODE]);
		},
	);

	it('meets the maintenance screen, still on its way under it, whose "Try again" goes home again', async () => {
		const server = fakeServer();
		server.answer(ROOMS, failed(503, 'maintenance'));
		const { rooms, steps } = setUp({ server });
		await settle();
		expect(rooms.state).toEqual({ kind: 'finding', way: 'mine' });
		expect(steps).toHaveLength(1);
		await steps[0]?.();
		expect(server.waysIn()).toEqual([ROOMS, ROOMS]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
	});

	it('goes nowhere from the maintenance screen once the session ended', async () => {
		const server = fakeServer();
		server.answer(ROOMS, failed(503, 'maintenance'));
		const { rooms, steps, session } = setUp({ server });
		await settle();
		session.logOut();
		await steps[0]?.();
		await settle();
		expect(server.waysIn()).toEqual([ROOMS]);
		expect(rooms.state).toEqual({ kind: 'waiting' });
	});
});

describe('a room’s link', () => {
	it('waits for the player to be in, saying its code meanwhile', () => {
		const { rooms, server } = setUp({ saved: 'none', linked: ROOM.code });
		expect(rooms.state).toEqual({ kind: 'waiting', code: ROOM.code });
		expect(server.calls).toEqual([]);
	});

	it('joins its room once a guest enters', async () => {
		const { rooms, server, session, sockets } = setUp({ saved: 'none', linked: ROOM.code });
		await session.replaceWith(signInAsGuest('Luna'));
		await settle();
		expect(server.waysIn()).toEqual([GUEST, BY_CODE]);
		const { connection } = await welcomed(rooms, sockets);
		expect(connection.state.phase).toBe('in');
	});

	it('joins its room once a provider’s sign-in that came back with it has the player in', async () => {
		const { rooms, server, webSignIn } = setUp({
			saved: 'none',
			linked: ROOM.code,
			back: { outcome: { kind: 'signed-in' }, room: ROOM.code },
		});
		expect(webSignIn?.state.kind).toBe('signingIn');
		expect(rooms.state.kind).toBe('waiting');
		await settle();
		await settle();
		expect(server.waysIn()).toEqual([HANDOFF, BY_CODE]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: ROOM });
	});

	it('waits on "Before you play", and joins its room once the player accepts', async () => {
		const { rooms, server, webSignIn } = setUp({
			saved: 'consent',
			linked: ROOM.code,
			back: { outcome: { kind: 'consent-required' }, room: ROOM.code },
		});
		expect(webSignIn?.state.kind).toBe('terms');
		expect(rooms.state.kind).toBe('waiting');
		await webSignIn?.accept();
		await settle();
		expect(server.waysIn()).toEqual([PENDING, BY_CODE]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: ROOM });
	});

	it('waits for a session that carries the terms', () => {
		const { rooms, server } = setUp({ saved: 'noConsent', linked: ROOM.code });
		expect(rooms.state.kind).toBe('waiting');
		expect(server.calls).toEqual([]);
	});

	it('is joined only once: the player who leaves goes home, and home again after signing in anew', async () => {
		const { rooms, server, sockets, session } = setUp({ linked: ROOM.code });
		await welcomed(rooms, sockets);
		rooms.leave();
		await settle();
		session.logOut();
		expect(rooms.state).toEqual({ kind: 'waiting' });
		await session.replaceWith(signInAsGuest('Luna'));
		await settle();
		expect(server.waysIn()).toEqual([BY_CODE, ROOMS, GUEST, ROOMS]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
	});

	it('to a room that no longer exists takes the player home, saying it’s gone', async () => {
		const server = fakeServer();
		server.answer(BY_CODE, failed(404, 'room_not_found'));
		const { rooms } = setUp({ server, linked: ROOM.code });
		const seen = record(rooms);
		await settle();
		expect(server.waysIn()).toEqual([BY_CODE, ROOMS]);
		expect(seen).toEqual([
			{ kind: 'finding', way: 'code', code: ROOM.code },
			{ kind: 'finding', way: 'mine', back: 'room.gone' },
			expect.objectContaining({ kind: 'room', room: MINE, way: 'mine', back: 'room.gone' }),
		]);
	});

	it('asked for too often takes the player home, saying to wait', async () => {
		const server = fakeServer();
		server.answer(BY_CODE, failed(429, 'too_many_attempts'));
		const { rooms } = setUp({ server, linked: ROOM.code });
		await settle();
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, back: 'room.tooManyAttempts' });
	});

	it('meets the maintenance screen, whose "Try again" looks for its room again', async () => {
		const server = fakeServer();
		server.answer(BY_CODE, failed(503, 'maintenance'));
		const { rooms, steps } = setUp({ server, linked: ROOM.code });
		await settle();
		expect(rooms.state).toEqual({ kind: 'finding', way: 'code', code: ROOM.code });
		await steps[0]?.();
		expect(server.waysIn()).toEqual([BY_CODE, BY_CODE]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: ROOM, way: 'code' });
	});
});

describe('a friend’s room’s code, typed before the player is in', () => {
	it('is where they get in, as with its link, and waits with it meanwhile', async () => {
		const { rooms, server, session, sockets } = setUp({ saved: 'none', startPublic: () => true });
		expect(rooms.invite(ROOM.code.toLowerCase())).toBe(true);
		expect(rooms.state).toEqual({ kind: 'waiting', code: ROOM.code });
		// The guest's request asks for no public room: that's not where they're going.
		expect(rooms.publicStart()).toBeUndefined();
		expect(server.calls).toEqual([]);
		await session.replaceWith(signInAsGuest('Luna'));
		await settle();
		expect(server.waysIn()).toEqual([GUEST, BY_CODE]);
		const { connection } = await welcomed(rooms, sockets);
		expect(connection.state.phase).toBe('in');
	});

	it('that finds no room takes them home, saying to check it', async () => {
		const server = fakeServer();
		server.answer(BY_CODE, failed(404, 'room_not_found'));
		const { rooms, session } = setUp({ server, saved: 'none' });
		rooms.invite(ROOM.code);
		await session.replaceWith(signInAsGuest('Luna'));
		await settle();
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, back: 'room.notFound' });
	});

	it('changes nothing where it’s no code, or the player is on their way already', () => {
		const out = setUp({ saved: 'none' });
		expect(out.rooms.invite('KM')).toBe(false);
		expect(out.rooms.state).toEqual({ kind: 'waiting' });
		const { rooms } = setUp({});
		const { state } = rooms;
		expect(rooms.invite(ROOM.code)).toBe(false);
		expect(rooms.state).toBe(state);
	});
});

describe('the Activity’s room', () => {
	it('is home, joined by itself once the platform’s sign-in has the player in', async () => {
		const signIn = store<SignInState>({ kind: 'signingIn' });
		const { rooms, server } = setUp({ activity: INSTANCE, signIn });
		expect(rooms.home).toBe('activity');
		expect(rooms.state).toEqual({ kind: 'waiting' });
		signIn.set({ kind: 'in' });
		expect(rooms.state).toEqual({ kind: 'finding', way: 'activity' });
		await settle();
		expect(server.calls[0]).toMatchObject({
			path: ACTIVITY,
			method: 'POST',
			body: { instanceId: INSTANCE, locale: 'es' },
		});
		expect(rooms.state).toMatchObject({ kind: 'room', room: ROOM, way: 'activity' });
	});

	it('gives way to a room’s link', async () => {
		const { rooms, server } = setUp({ activity: INSTANCE, linked: ROOM.code });
		await settle();
		expect(server.waysIn()).toEqual([BY_CODE]);
		expect(rooms.state).toMatchObject({ kind: 'room', way: 'code' });
	});

	it('is where leaving another room goes, never the player’s own', async () => {
		const server = fakeServer();
		server.answer(ACTIVITY, { status: 200, body: CALL });
		const { rooms, sockets } = setUp({ server, activity: INSTANCE, linked: ROOM.code });
		await welcomed(rooms, sockets);
		rooms.leave();
		expect(rooms.state).toEqual({ kind: 'finding', way: 'activity' });
		await settle();
		expect(server.waysIn()).toEqual([BY_CODE, ACTIVITY]);
		expect(rooms.state).toMatchObject({ kind: 'room', way: 'activity' });
	});

	it.each([
		{ status: 400, code: 'bad_instance' },
		{ status: 403, code: 'discord_login_required' },
		{ status: 403, code: 'not_in_instance' },
		{ status: 502, code: 'instance_check_failed' },
		{ status: 503, code: 'instance_check_unavailable' },
	])('answered $code, says it couldn’t be reached', async ({ status, code }) => {
		const server = fakeServer();
		server.answer(ACTIVITY, failed(status, code));
		const { rooms } = setUp({ server, activity: INSTANCE });
		await settle();
		expect(rooms.state).toEqual({ kind: 'failed', failure: 'room.activityUnreachable' });
	});

	it('asked for too often lately, says so in its own words, not creating’s', async () => {
		const server = fakeServer();
		server.answer(ACTIVITY, failed(429, 'too_many_rooms'));
		const { rooms } = setUp({ server, activity: INSTANCE });
		await settle();
		expect(rooms.state).toEqual({ kind: 'failed', failure: 'room.activityTooOften' });
	});

	it('says it couldn’t be reached too when the platform never says which Activity this is', async () => {
		const { rooms, server } = setUp({ activity: 'unreachable' });
		await settle();
		expect(rooms.state).toEqual({ kind: 'failed', failure: 'room.activityUnreachable' });
		expect(server.calls).toEqual([]);
	});

	it('is asked for again only on "Try again"', async () => {
		const server = fakeServer();
		server.answer(ACTIVITY, failed(502, 'instance_check_failed'));
		const { rooms, clock } = setUp({ server, activity: INSTANCE });
		await settle();
		clock.advance(24 * HOUR * 1000);
		await settle();
		expect(server.waysIn()).toEqual([ACTIVITY]);
		await rooms.retry();
		expect(server.waysIn()).toEqual([ACTIVITY, ACTIVITY]);
		expect(rooms.state).toMatchObject({ kind: 'room', way: 'activity' });
	});

	it('says why a stay there ended without the player leaving, with "Try again", rather than going back in', async () => {
		const { rooms, server, sockets } = setUp({ activity: INSTANCE });
		const { socket } = await welcomed(rooms, sockets);
		socket.receive({ t: 'err', code: 'kicked' });
		socket.close(4010, 'kicked');
		await settle();
		expect(rooms.state).toEqual({ kind: 'failed', failure: 'room.blocked' });
		expect(server.waysIn()).toEqual([ACTIVITY, ACTIVITY]);
		expect(sockets.opened).toHaveLength(1);
		await rooms.retry();
		expect(server.waysIn()).toEqual([ACTIVITY, ACTIVITY, ACTIVITY]);
		expect(rooms.state).toMatchObject({ kind: 'room', way: 'activity' });
	});

	it('says the same after a reload there, which came back by the room’s code', async () => {
		const { rooms, sockets } = setUp({ activity: INSTANCE, linked: ROOM.code });
		const { socket } = await welcomed(rooms, sockets);
		socket.close(4010, 'kicked');
		await settle();
		expect(rooms.state).toEqual({ kind: 'failed', failure: 'room.blocked' });
		expect(sockets.opened).toHaveLength(1);
	});

	it('leaves the player out of it as they decline its live door, with "Try again", rather than meeting the door again', async () => {
		const { rooms, server, sockets } = setUp({ activity: INSTANCE });
		await settle();
		sockets.last().open();
		sockets.last().receive({ t: 'live', streamers: ['Sol'] });
		expect(stay(rooms).connection.state).toEqual({ phase: 'door', streamers: ['Sol'] });
		// "Go back", at the door.
		rooms.leave();
		await settle();
		expect(rooms.state).toEqual({ kind: 'failed', failure: 'room.left' });
		expect(server.waysIn()).toEqual([ACTIVITY, ACTIVITY]);
		expect(sockets.opened).toHaveLength(1);
		// "Try again" meets the door again, on the player's press.
		await rooms.retry();
		await settle();
		expect(sockets.opened).toHaveLength(2);
		sockets.last().open();
		sockets.last().receive({ t: 'live', streamers: ['Sol'] });
		expect(stay(rooms).connection.state).toEqual({ phase: 'door', streamers: ['Sol'] });
	});
});

describe('leaving a room', () => {
	it('at a friend’s live door, on the web, goes home, which is another room', async () => {
		const { rooms, server, sockets } = setUp({ linked: ROOM.code });
		await settle();
		sockets.last().open();
		sockets.last().receive({ t: 'live', streamers: ['Sol'] });
		rooms.leave();
		await settle();
		expect(server.waysIn()).toEqual([BY_CODE, ROOMS]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
		expect(rooms.state).not.toHaveProperty('back');
	});

	it('never goes back into the room left, where home gives that room: says the player left', async () => {
		const server = fakeServer();
		server.answer(ROOMS, { status: 200, body: ROOM });
		const { rooms, sockets } = setUp({ server, linked: ROOM.code });
		await welcomed(rooms, sockets);
		rooms.leave();
		await settle();
		expect(rooms.state).toEqual({ kind: 'failed', failure: 'room.left' });
		expect(sockets.opened).toHaveLength(1);
	});

	it('tells the room and closes its socket, and the player goes home', async () => {
		const { rooms, sockets, server } = setUp({ linked: ROOM.code });
		const { socket, connection } = await welcomed(rooms, sockets);
		rooms.leave();
		expect(socket.frames.map((frame) => JSON.parse(frame))).toContainEqual({
			t: 'act',
			type: 'room.leave',
		});
		expect(socket.closedWith).toBe(1000);
		expect(connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
		// Their own choice: home says nothing of it.
		expect(rooms.state).toEqual({ kind: 'finding', way: 'mine' });
		await settle();
		expect(server.waysIn()).toEqual([BY_CODE, ROOMS]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
		expect(rooms.state).not.toHaveProperty('back');
	});

	it('does nothing out of a room', async () => {
		const server = fakeServer();
		server.answer(ROOMS, failed(503, 'servers_full'));
		const { rooms } = setUp({ server });
		await settle();
		rooms.leave();
		expect(rooms.state).toEqual({ kind: 'failed', failure: 'room.serversFull' });
		expect(server.waysIn()).toEqual([ROOMS]);
	});

	it.each(['left', ''])(
		'from another tab or device takes the player home, saying they left (reason %j)',
		async (reason) => {
			const { rooms, sockets } = setUp({ linked: ROOM.code });
			const { socket, connection } = await welcomed(rooms, sockets);
			// The room closes this socket normally as the player leaves from another of theirs.
			socket.close(NORMAL_CLOSE, reason);
			expect(connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
			expect(rooms.state).toEqual({ kind: 'finding', way: 'mine', back: 'room.left' });
			// On the way home, a reload doesn't go back into that room by itself.
			expect(addressedRoom(rooms.state)).toBeUndefined();
			await settle();
			expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, back: 'room.left' });
		},
	);
});

/** A friend's room, which a code typed in a room, or a link, names. */
const FRIENDS: RoomRef = { roomId: '9d2a'.repeat(16), code: 'ZQWD' };
const FRIENDS_BY_CODE = `/api/rooms/by-code/${FRIENDS.code}`;
const ticketFor = (room: RoomRef) => `/api/rooms/${room.roomId}/ticket`;

/** The messages a socket sent, as the room reads them. */
const sentOn = (socket: { readonly frames: readonly string[] }): unknown[] =>
	socket.frames.map((frame) => JSON.parse(frame) as unknown);

describe('a code typed in a room', () => {
	it('is looked for while the player stays where they are', async () => {
		const server = fakeServer();
		server.answer(FRIENDS_BY_CODE, { status: 200, body: FRIENDS });
		const { rooms, sockets } = setUp({ server, linked: ROOM.code });
		const { connection } = await welcomed(rooms, sockets);
		await expect(rooms.find(FRIENDS.code)).resolves.toEqual({ room: FRIENDS });
		expect(server.waysIn()).toEqual([BY_CODE, FRIENDS_BY_CODE]);
		expect(stay(rooms)).toMatchObject({ room: ROOM, connection });
		expect(connection.state.phase).toBe('in');
		expect(sockets.opened).toHaveLength(1);
	});

	it.each([
		{ status: 404, code: 'room_not_found', text: 'room.notFound' },
		{ status: 429, code: 'too_many_attempts', text: 'room.tooManyAttempts' },
	] as const)(
		'answered $code, says $text, and the player stays where they are',
		async ({ status, code, text }) => {
			const server = fakeServer();
			server.answer(FRIENDS_BY_CODE, failed(status, code));
			const { rooms, sockets } = setUp({ server, linked: ROOM.code });
			const { connection } = await welcomed(rooms, sockets);
			await expect(rooms.find(FRIENDS.code)).resolves.toEqual({ failure: text });
			expect(stay(rooms)).toMatchObject({ room: ROOM, connection });
			expect(connection.state.phase).toBe('in');
		},
	);

	it('meeting the server’s maintenance, says so, and the player stays', async () => {
		const server = fakeServer();
		server.answer(FRIENDS_BY_CODE, failed(503, 'maintenance'));
		const { rooms, sockets } = setUp({ server, linked: ROOM.code });
		await welcomed(rooms, sockets);
		await expect(rooms.find(FRIENDS.code)).resolves.toEqual({ maintenance: true });
		expect(stay(rooms).room).toEqual(ROOM);
	});
});

describe('moving to the room a code found', () => {
	it('tells the room left first, which drops the player at once, then joins the new one', async () => {
		const server = fakeServer();
		const { rooms, sockets } = setUp({ server, linked: ROOM.code });
		const seen = record(rooms);
		const { socket, connection } = await welcomed(rooms, sockets);
		rooms.move(FRIENDS);
		// The room left heard it, and its socket closed normally, before anything of the new room.
		expect(sentOn(socket).at(-1)).toEqual({ t: 'act', type: 'room.leave' });
		expect(socket.closedWith).toBe(NORMAL_CLOSE);
		expect(connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
		expect(server.calls.map(({ path }) => path)).not.toContain(ticketFor(FRIENDS));
		// In the new room at once, never on the way home or in no room.
		expect(seen.map(({ kind }) => kind)).toEqual(['finding', 'room', 'room']);
		expect(rooms.state).toMatchObject({ kind: 'room', room: FRIENDS, way: 'code' });
		expect(rooms.state).not.toHaveProperty('back');
		expect(addressedRoom(rooms.state)).toBe(FRIENDS.code);
		// Then the new room's ticket and socket.
		const moved = await welcomed(rooms, sockets);
		expect(server.calls.at(-1)?.path).toBe(ticketFor(FRIENDS));
		expect(moved.socket.path).toBe(roomSocketPath(FRIENDS.roomId, 'tkt-2', 'web'));
		expect(moved.connection.state.phase).toBe('in');
		// Nothing more reached the room left.
		const acts = sentOn(socket).filter((message) => (message as { t: string }).t === 'act');
		expect(acts).toHaveLength(1);
	});

	it('takes the player home from there as from any room: Leave asks for home', async () => {
		const { rooms, sockets, server } = setUp({ linked: ROOM.code });
		await welcomed(rooms, sockets);
		rooms.move(FRIENDS);
		await welcomed(rooms, sockets);
		rooms.leave();
		await settle();
		expect(server.waysIn()).toEqual([BY_CODE, ROOMS]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
	});

	it('does nothing out of a room', async () => {
		const server = fakeServer();
		server.answer(ROOMS, failed(503, 'servers_full'));
		const { rooms, sockets } = setUp({ server });
		await settle();
		rooms.move(FRIENDS);
		expect(rooms.state).toEqual({ kind: 'failed', failure: 'room.serversFull' });
		expect(sockets.opened).toHaveLength(0);
	});

	it('in Discord, leaves the Activity’s room for the friend’s, and Leave goes back to it', async () => {
		const server = fakeServer();
		server.answer(ACTIVITY, { status: 200, body: CALL }, { status: 200, body: CALL });
		const { rooms, sockets } = setUp({ server, activity: INSTANCE });
		const call = await welcomed(rooms, sockets);
		rooms.move(FRIENDS);
		expect(sentOn(call.socket).at(-1)).toEqual({ t: 'act', type: 'room.leave' });
		// Home is the Activity's room, another than this one: Leave goes back to it, whoever's here.
		expect(rooms.state).toMatchObject({ room: FRIENDS, way: 'code', homeElsewhere: true });
		await welcomed(rooms, sockets);
		rooms.leave();
		await settle();
		expect(server.waysIn()).toEqual([ACTIVITY, ACTIVITY]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: CALL, way: 'activity' });
		expect(rooms.state).not.toHaveProperty('homeElsewhere');
	});

	it('on the web, has no home elsewhere: the player’s own room is as empty as one alone', async () => {
		const { rooms, sockets } = setUp();
		await welcomed(rooms, sockets);
		rooms.move(FRIENDS);
		expect(rooms.state).not.toHaveProperty('homeElsewhere');
	});
});

describe('a public room asked for from the Activity’s room', () => {
	it('is looked for in the player’s language while they stay where they are', async () => {
		const server = fakeServer();
		server.answer(ACTIVITY, { status: 200, body: CALL });
		server.answer(ROOMS, { status: 200, body: PUBLIC });
		const { rooms, sockets } = setUp({ server, activity: INSTANCE });
		const { connection } = await welcomed(rooms, sockets);
		await expect(rooms.findPublic()).resolves.toEqual({ room: PUBLIC });
		expect(server.calls.at(-1)).toMatchObject({
			path: ROOMS,
			method: 'POST',
			body: { public: true, locale: 'es' },
		});
		expect(stay(rooms)).toMatchObject({ room: CALL, way: 'activity', connection });
		expect(connection.state.phase).toBe('in');
	});

	it.each([
		{ status: 429, code: 'too_many_rooms', text: 'failure.wait' },
		{ status: 503, code: 'servers_full', text: 'room.serversFull' },
	] as const)(
		'answered $code, says $text, and the player stays where they are',
		async ({ status, code, text }) => {
			const server = fakeServer();
			server.answer(ACTIVITY, { status: 200, body: CALL });
			server.answer(ROOMS, failed(status, code));
			const { rooms, sockets } = setUp({ server, activity: INSTANCE });
			const { connection } = await welcomed(rooms, sockets);
			await expect(rooms.findPublic()).resolves.toEqual({ failure: text });
			expect(stay(rooms)).toMatchObject({ room: CALL, connection });
		},
	);

	it('meeting the server’s maintenance, says so, and the player stays', async () => {
		const server = fakeServer();
		server.answer(ACTIVITY, { status: 200, body: CALL });
		server.answer(ROOMS, failed(503, 'maintenance'));
		const { rooms, sockets } = setUp({ server, activity: INSTANCE });
		await welcomed(rooms, sockets);
		await expect(rooms.findPublic()).resolves.toEqual({ maintenance: true });
		expect(stay(rooms).room).toEqual(CALL);
	});

	it('takes the player there from the Activity’s room, which hears they left, and Leave goes back', async () => {
		const server = fakeServer();
		server.answer(ACTIVITY, { status: 200, body: CALL }, { status: 200, body: CALL });
		const { rooms, sockets } = setUp({ server, activity: INSTANCE });
		const call = await welcomed(rooms, sockets);
		rooms.move(PUBLIC, 'public');
		expect(sentOn(call.socket).at(-1)).toEqual({ t: 'act', type: 'room.leave' });
		expect(rooms.state).toMatchObject({ room: PUBLIC, way: 'public', homeElsewhere: true });
		await welcomed(rooms, sockets);
		rooms.leave();
		await settle();
		expect(server.waysIn()).toEqual([ACTIVITY, ACTIVITY]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: CALL, way: 'activity' });
	});

	it('is looked for in another language where one is named, as the way to a room in it asks', async () => {
		const server = fakeServer();
		server.answer(ACTIVITY, { status: 200, body: CALL });
		server.answer(ROOMS, { status: 200, body: PUBLIC });
		const { rooms, sockets } = setUp({ server, activity: INSTANCE });
		await welcomed(rooms, sockets);
		await expect(rooms.findPublic('en')).resolves.toEqual({ room: PUBLIC });
		expect(server.calls.at(-1)).toMatchObject({ body: { public: true, locale: 'en' } });
	});

	it('keeps the Activity’s room as home from one public room to another, as in another language', async () => {
		const server = fakeServer();
		server.answer(ACTIVITY, { status: 200, body: CALL }, { status: 200, body: CALL });
		const { rooms, sockets } = setUp({ server, activity: INSTANCE });
		await welcomed(rooms, sockets);
		rooms.move(PUBLIC, 'public');
		const first = await welcomed(rooms, sockets);
		const other: RoomRef = { roomId: 'f1e2'.repeat(16), code: 'OTRA' };
		rooms.move(other, 'public');
		expect(sentOn(first.socket).at(-1)).toEqual({ t: 'act', type: 'room.leave' });
		expect(rooms.state).toMatchObject({ room: other, way: 'public', homeElsewhere: true });
		await welcomed(rooms, sockets);
		rooms.leave();
		await settle();
		expect(server.waysIn()).toEqual([ACTIVITY, ACTIVITY]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: CALL, way: 'activity' });
	});
});

describe('the player’s own room asked for from a public room', () => {
	const givesPublic = { status: 200, body: PUBLIC };
	const alone = () => true;

	it('is looked for in the player’s language while they stay where they are', async () => {
		const server = fakeServer();
		server.answer(ROOMS, givesPublic);
		const { rooms, sockets } = setUp({ server, startPublic: alone });
		const { connection } = await welcomed(rooms, sockets);
		await expect(rooms.findMine()).resolves.toEqual({ room: MINE });
		expect(server.calls.at(-1)).toMatchObject({
			path: ROOMS,
			method: 'POST',
			body: { mine: true, locale: 'es' },
		});
		expect(stay(rooms)).toMatchObject({ room: PUBLIC, way: 'public', connection });
		expect(connection.state.phase).toBe('in');
	});

	it.each([
		{ status: 429, code: 'too_many_rooms', text: 'room.tooManyRooms' },
		{ status: 503, code: 'servers_full', text: 'room.serversFull' },
	] as const)(
		'answered $code, says $text, and the player stays where they are',
		async ({ status, code, text }) => {
			const server = fakeServer();
			server.answer(ROOMS, givesPublic, failed(status, code));
			const { rooms, sockets } = setUp({ server, startPublic: alone });
			const { connection } = await welcomed(rooms, sockets);
			await expect(rooms.findMine()).resolves.toEqual({ failure: text });
			expect(stay(rooms)).toMatchObject({ room: PUBLIC, connection });
		},
	);

	it('meeting the server’s maintenance, says so, and the player stays', async () => {
		const server = fakeServer();
		server.answer(ROOMS, givesPublic, failed(503, 'maintenance'));
		const { rooms, sockets } = setUp({ server, startPublic: alone });
		await welcomed(rooms, sockets);
		await expect(rooms.findMine()).resolves.toEqual({ maintenance: true });
		expect(stay(rooms).room).toEqual(PUBLIC);
	});

	it('takes the player there from the public room, which hears they left, as their own', async () => {
		const server = fakeServer();
		server.answer(ROOMS, givesPublic);
		const { rooms, sockets } = setUp({ server, startPublic: alone });
		const { socket } = await welcomed(rooms, sockets);
		rooms.move(MINE, 'mine');
		expect(sentOn(socket).at(-1)).toEqual({ t: 'act', type: 'room.leave' });
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine' });
		expect(rooms.state).not.toHaveProperty('homeElsewhere');
		const there = await welcomed(rooms, sockets);
		expect(there.socket.path).toBe(roomSocketPath(MINE.roomId, 'tkt-2', 'web'));
		// Nothing more was asked of the server on the way: the room was the one already found.
		expect(server.waysIn()).toEqual([ROOMS]);
	});
});

describe('a public room’s move to a fuller one', () => {
	const FULLER: RoomRef = { roomId: 'f1e2'.repeat(16), code: 'FULL' };
	const givesPublic = { status: 200, body: PUBLIC };
	const alone = () => true;

	it('takes the player into the fuller room at once, never home, and tells the room left nothing', async () => {
		const server = fakeServer();
		server.answer(ROOMS, givesPublic);
		const { rooms, sockets } = setUp({ server, startPublic: alone });
		const { socket, connection } = await welcomed(rooms, sockets);
		const seen = record(rooms);
		socket.receive({ t: 'moved', room: FULLER });
		socket.close(4014, 'moved');
		expect(connection.state).toEqual({ phase: 'out', exit: { why: 'moved', room: FULLER } });
		// Straight from one room to the other: no way in, no screen, between them.
		expect(seen.map(({ kind }) => kind)).toEqual(['room', 'room']);
		expect(rooms.state).toMatchObject({ kind: 'room', room: FULLER, way: 'public' });
		expect(rooms.state).not.toHaveProperty('back');
		expect(addressedRoom(rooms.state)).toBe(FULLER.code);
		const there = await welcomed(rooms, sockets);
		expect(there.socket.path).toBe(roomSocketPath(FULLER.roomId, 'tkt-2', 'web'));
		expect(there.connection.state.phase).toBe('in');
		expect(server.waysIn()).toEqual([ROOMS]);
		// The server moved them: the room left hears no leave from here.
		expect(sentOn(socket).filter((message) => (message as { t: string }).t === 'act')).toEqual([]);
	});

	it('finds another public room, never that one, where the fuller room is gone before they got in', async () => {
		const server = fakeServer();
		server.answer(ROOMS, givesPublic, { status: 200, body: FRIENDS });
		const { rooms, sockets } = setUp({ server, startPublic: alone });
		const { socket } = await welcomed(rooms, sockets);
		socket.receive({ t: 'moved', room: FULLER });
		await settle();
		const there = sockets.last();
		there.open();
		there.close(4012, 'expired');
		await settle();
		expect(server.calls.filter((call) => call.path === ROOMS).map((call) => call.body)).toEqual([
			{ public: true, locale: 'es' },
			{ public: true, locale: 'es', skip: FULLER.roomId },
		]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: FRIENDS, way: 'public' });
		expect(rooms.state).not.toHaveProperty('back');
	});

	it('goes home as from any room once they got in there, when it’s gone later', async () => {
		const server = fakeServer();
		server.answer(ROOMS, givesPublic);
		const { rooms, sockets } = setUp({ server, startPublic: alone });
		const { socket } = await welcomed(rooms, sockets);
		socket.receive({ t: 'moved', room: FULLER });
		const there = await welcomed(rooms, sockets);
		there.socket.close(4012, 'expired');
		await settle();
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine', back: 'room.gone' });
	});

	it('says the connection was lost, with Try again, on a move’s close that came without where', () => {
		expect(stayEnd({ why: 'closed', reason: 'moved', code: 4014 })).toEqual({
			kind: 'stopped',
			text: 'room.lost',
			again: 'failure.retry',
		});
		expect(stayEnd({ why: 'moved', room: FULLER })).toEqual({ kind: 'moved', room: FULLER });
	});
});

describe('a room’s link, opened where the player was in another room', () => {
	const LAST: KeptRoom = { room: FRIENDS, player: LUNA };

	it('leaves the room they were last in once the link’s is found, telling it once it lets them in, then joins the link’s', async () => {
		const { rooms, sockets, server, leftBehind } = setUp({ linked: ROOM.code, last: LAST });
		await settle();
		expect(leftBehind).toEqual([FRIENDS]);
		// The link's room found first, then the room left opened, then the link's.
		expect(server.calls.map(({ path }) => path)).toEqual([
			BY_CODE,
			ticketFor(FRIENDS),
			ticketFor(ROOM),
		]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: ROOM, way: 'code' });
		const left = sockets.opened.find(({ path }) => path.includes(FRIENDS.roomId));
		if (!left) throw new Error('The room left behind was never opened');
		left.open();
		left.receive(WELCOME);
		expect(sentOn(left)).toContainEqual({ t: 'act', type: 'room.leave' });
		expect(left.closedWith).toBe(NORMAL_CLOSE);
		// The link's room is the player's stay, and nothing on screen follows the room left.
		const joined = sockets.opened.find(({ path }) => path.includes(ROOM.roomId));
		if (!joined) throw new Error('The link’s room was never opened');
		joined.open();
		joined.receive(WELCOME);
		expect(stay(rooms).connection.state.phase).toBe('in');
		expect(sentOn(joined)).not.toContainEqual({ t: 'act', type: 'room.leave' });
	});

	it('leaves nothing where the link is the room they were last in, as on a reload', async () => {
		const { leftBehind, rooms, sockets } = setUp({
			linked: ROOM.code,
			last: { room: ROOM, player: LUNA },
		});
		const { socket } = await welcomed(rooms, sockets);
		expect(leftBehind).toEqual([]);
		expect(sockets.opened).toHaveLength(1);
		expect(stay(rooms).room).toEqual(ROOM);
		expect(sentOn(socket)).not.toContainEqual({ t: 'act', type: 'room.leave' });
	});

	it('leaves nothing where the link finds no room: home, which may be that room, says why', async () => {
		const server = fakeServer();
		server.answer(BY_CODE, failed(404, 'room_not_found'));
		// The player was last in their own room, which home gives back.
		const { leftBehind, rooms, sockets } = setUp({
			server,
			linked: ROOM.code,
			last: { room: MINE, player: LUNA },
		});
		const { socket, connection } = await welcomed(rooms, sockets);
		expect(leftBehind).toEqual([]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, way: 'mine', back: 'room.gone' });
		expect(sockets.opened).toHaveLength(1);
		expect(connection.state.phase).toBe('in');
		expect(sentOn(socket)).not.toContainEqual({ t: 'act', type: 'room.leave' });
	});

	it('calls off a leave still on its way as the player goes back into that room', async () => {
		// The player was last in their own room, and the link's room ends their stay at once.
		const { leftBehind, rooms, sockets } = setUp({
			linked: ROOM.code,
			last: { room: MINE, player: LUNA },
		});
		await settle();
		expect(leftBehind).toEqual([MINE]);
		const left = sockets.opened.find(({ path }) => path.includes(MINE.roomId));
		const joined = sockets.opened.find(({ path }) => path.includes(ROOM.roomId));
		if (!left || !joined) throw new Error('A room was never opened');
		joined.open();
		joined.receive(WELCOME);
		// The host takes the player out before the room left let them in: home is that room.
		joined.close(4010, 'removed');
		await settle();
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, back: 'room.removed' });
		// The room left behind closed with nothing told, before the stay there opened its own socket.
		expect(left.closedWith).toBe(NORMAL_CLOSE);
		expect(sentOn(left)).toEqual([]);
		const home = sockets.last();
		expect(home).not.toBe(left);
		expect(home.path).toContain(MINE.roomId);
		home.open();
		home.receive(WELCOME);
		expect(stay(rooms).connection.state.phase).toBe('in');
		expect(sentOn(home)).not.toContainEqual({ t: 'act', type: 'room.leave' });
		// Letting the player in afterwards, the room left behind tells nothing.
		left.open();
		left.receive(WELCOME);
		expect(sentOn(left)).toEqual([]);
	});

	it('leaves nothing of another player’s, signed in on the device before', async () => {
		const { leftBehind } = setUp({ linked: ROOM.code, last: { room: FRIENDS, player: 'p-sol' } });
		await settle();
		expect(leftBehind).toEqual([]);
	});

	it('leaves nothing where the page opened with no link: it goes home', async () => {
		const { leftBehind, rooms } = setUp({ last: LAST });
		await settle();
		expect(leftBehind).toEqual([]);
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE });
	});

	it('leaves it once the player may first play', async () => {
		const { leftBehind, session } = setUp({ saved: 'none', linked: ROOM.code, last: LAST });
		await settle();
		expect(leftBehind).toEqual([]);
		await session.replaceWith(signInAsGuest('Luna'));
		await settle();
		expect(leftBehind).toEqual([FRIENDS]);
	});
});

describe('leaveGoesSomewhere', () => {
	const ANA = 'p-ana';
	const BOT = 'b-1';

	/** The room with Luna and `others`, those of them in `online` here now, and `audience` watching. */
	function room(
		others: readonly { readonly id: string; readonly bot?: boolean }[],
		online: readonly string[],
		audience = 0,
	): RoomSnapshot {
		const base = view();
		return {
			you: LUNA,
			seq: 1,
			view: {
				...base,
				players: [
					...base.players,
					...others.map(({ id, bot = false }) => ({
						id,
						name: id,
						role: 'player' as const,
						platform: bot ? 'bot' : 'web',
						avatar: null,
						character: null,
						level: bot ? null : 1,
					})),
				],
				audience: { ...base.audience, count: audience },
			},
			private: null,
			online: [LUNA, ...online],
		};
	}

	it('is so where someone else is in the room: a person here now, or anyone in its audience', () => {
		expect(leaveGoesSomewhere({ way: 'code' }, room([{ id: ANA }], [ANA]))).toBe(true);
		expect(leaveGoesSomewhere({ way: 'mine' }, room([{ id: ANA }], [ANA]))).toBe(true);
		expect(leaveGoesSomewhere({ way: 'mine' }, room([], [], 2))).toBe(true);
	});

	it('isn’t alone, with bots, or with those away, where home is that room or one as empty', () => {
		expect(leaveGoesSomewhere({ way: 'mine' }, room([], []))).toBe(false);
		expect(leaveGoesSomewhere({ way: 'code' }, room([{ id: BOT, bot: true }], [BOT]))).toBe(false);
		expect(leaveGoesSomewhere({ way: 'code' }, room([{ id: ANA }], []))).toBe(false);
	});

	it('isn’t in the Activity’s room, which home finds again, nor before the room says who’s in it', () => {
		expect(leaveGoesSomewhere({ way: 'activity' }, room([{ id: ANA }], [ANA], 3))).toBe(false);
		expect(leaveGoesSomewhere({ way: 'code' }, undefined)).toBe(false);
	});

	it('is so in a public room, alone too, by the room rather than the way in: it goes to their own', () => {
		const lone = room([], []);
		const open = { ...lone, view: { ...lone.view, public: true as const } };
		expect(leaveGoesSomewhere({ way: 'public' }, open)).toBe(true);
		expect(leaveGoesSomewhere({ way: 'code' }, open)).toBe(true);
		expect(leaveGoesSomewhere({ way: 'code' }, lone)).toBe(false);
		expect(leaveGoesSomewhere({ way: 'public' }, undefined)).toBe(false);
	});

	it('is so alone too where home is another room the page found, as the Activity’s', () => {
		const away = { way: 'code', homeElsewhere: true } as const;
		expect(leaveGoesSomewhere(away, room([], []))).toBe(true);
		expect(leaveGoesSomewhere(away, room([{ id: BOT, bot: true }], [BOT]))).toBe(true);
		expect(leaveGoesSomewhere(away, undefined)).toBe(false);
	});

	it('counts nobody else for the player alone in the room’s audience', () => {
		const alone = room([], [], 1);
		const watching = { ...alone, audience: { points: 0 } };
		expect(othersHere(watching)).toBe(false);
		expect(
			othersHere({
				...watching,
				view: { ...watching.view, audience: { ...watching.view.audience, count: 2 } },
			}),
		).toBe(true);
		expect(othersHere(alone)).toBe(true);
	});
});

describe('the audience across a reload', () => {
	const IN_AUDIENCE: Welcome = { ...WELCOME, audience: { points: 40 } };
	const OTHER: RoomRef = { roomId: '7c1e'.repeat(16), code: 'ZQWD' };

	/** The device's storage, which outlives the page. */
	function device(): Platform['storage'] {
		const kept = new Map<string, string>();
		return {
			available: true,
			get: (key) => kept.get(key),
			set(key, value) {
				kept.set(key, value);
				return true;
			},
		};
	}

	/** A page the room's `welcome` put in its audience, opened as `options` say. */
	async function inAudience(options: SetUpOptions) {
		const page = setUp(options);
		await settle();
		const socket = page.sockets.last();
		socket.open();
		socket.receive(IN_AUDIENCE);
		return page;
	}

	/** The path of the first socket a page opens to `room`, with the ticket it gets. */
	const firstPath = (room: RoomRef, ticket: string, audience: boolean) =>
		roomSocketPath(room.roomId, ticket, 'web', { audience });

	it('opens the first socket to that room asking to go back to the audience', async () => {
		const storage = device();
		await inAudience({ storage, linked: ROOM.code });
		// The page loads again, with the room's code in its address.
		const { sockets } = setUp({ storage, linked: ROOM.code });
		await settle();
		expect(sockets.opened.map((socket) => socket.path)).toEqual([firstPath(ROOM, 'tkt-1', true)]);
	});

	it('does so for the Activity’s room, which the page finds again with no code', async () => {
		const storage = device();
		await inAudience({ storage, activity: INSTANCE });
		const { sockets } = setUp({ storage, activity: INSTANCE });
		await settle();
		expect(sockets.last().path).toBe(firstPath(ROOM, 'tkt-1', true));
	});

	it('opens a socket to another room as anyone new', async () => {
		const storage = device();
		await inAudience({ storage, linked: ROOM.code });
		const server = fakeServer();
		server.answer(`/api/rooms/by-code/${OTHER.code}`, { status: 200, body: OTHER });
		server.answer(`/api/rooms/${OTHER.roomId}/ticket`, { status: 200, body: { ticket: 'tkt-7' } });
		const { sockets } = setUp({ storage, server, linked: OTHER.code });
		await settle();
		expect(sockets.last().path).toBe(firstPath(OTHER, 'tkt-7', false));
	});

	it('opens the first socket as anyone new after the player left', async () => {
		const storage = device();
		const { rooms } = await inAudience({ storage, linked: ROOM.code });
		rooms.leave();
		const reloaded = setUp({ storage, linked: ROOM.code });
		await settle();
		expect(reloaded.sockets.last().path).toBe(firstPath(ROOM, 'tkt-1', false));
	});

	it('opens the first socket as anyone new after a member’s welcome', async () => {
		const storage = device();
		const { sockets } = await inAudience({ storage, linked: ROOM.code });
		// Seated, as an invitation accepted does.
		sockets.last().receive({ ...WELCOME, seq: 2 });
		const reloaded = setUp({ storage, linked: ROOM.code });
		await settle();
		expect(reloaded.sockets.last().path).toBe(firstPath(ROOM, 'tkt-1', false));
	});
});

describe('a stay the host ends', () => {
	it('by removing the player, takes them home, saying they may come back', async () => {
		const { rooms, sockets } = setUp({ linked: ROOM.code });
		const { socket, connection } = await welcomed(rooms, sockets);
		socket.receive({ t: 'err', code: 'removed' });
		socket.close(4010, 'removed');
		expect(connection.state).toEqual({
			phase: 'out',
			exit: { why: 'closed', reason: 'removed', code: 4010 },
		});
		expect(rooms.state).toEqual({ kind: 'finding', way: 'mine', back: 'room.removed' });
		// On the way home, a reload doesn't go back into that room by itself.
		expect(addressedRoom(rooms.state)).toBeUndefined();
		await settle();
		expect(rooms.state).toMatchObject({
			kind: 'room',
			room: MINE,
			way: 'mine',
			back: 'room.removed',
		});
	});

	it('by blocking the player, takes them home, saying they can’t come back', async () => {
		const { rooms, sockets } = setUp({ linked: ROOM.code });
		const { socket } = await welcomed(rooms, sockets);
		socket.receive({ t: 'err', code: 'kicked' });
		socket.close(4010, 'kicked');
		expect(rooms.state).toEqual({ kind: 'finding', way: 'mine', back: 'room.blocked' });
	});

	it('by blocking the player, says the same when they try to come back with the code', async () => {
		const { rooms, sockets } = setUp({ linked: ROOM.code });
		await settle();
		const socket = sockets.last();
		socket.open();
		socket.close(4003, 'kicked');
		expect(rooms.state).toEqual({ kind: 'finding', way: 'mine', back: 'room.blocked' });
	});

	it('in the player’s own room, takes them home all the same, which the server makes a new room', async () => {
		const server = fakeServer();
		server.answer(ROOMS, { status: 200, body: MINE }, { status: 200, body: NEW_MINE });
		const { rooms, sockets } = setUp({ server });
		const { socket } = await welcomed(rooms, sockets);
		socket.close(4010, 'kicked');
		await settle();
		expect(server.waysIn()).toEqual([ROOMS, ROOMS]);
		expect(rooms.state).toMatchObject({
			kind: 'room',
			room: NEW_MINE,
			way: 'mine',
			back: 'room.blocked',
		});
	});

	it('says why only while home has them: going home again says nothing of it', async () => {
		const { rooms, sockets } = setUp({ linked: ROOM.code });
		const { socket } = await welcomed(rooms, sockets);
		socket.close(4010, 'removed');
		await welcomed(rooms, sockets);
		expect(rooms.state).toMatchObject({ kind: 'room', back: 'room.removed' });
		rooms.leave();
		expect(rooms.state).toEqual({ kind: 'finding', way: 'mine' });
	});

	it('takes the player out, while another end leaves them in the room, whose panel says why', async () => {
		const { rooms, sockets } = setUp();
		const { socket, connection } = await welcomed(rooms, sockets);
		socket.close(4009, 'replaced');
		expect(connection.state).toMatchObject({ phase: 'out', exit: { reason: 'replaced' } });
		expect(rooms.state).toMatchObject({ kind: 'room', connection });
	});
});

const LOST: StayOutcome = { kind: 'stopped', text: 'room.lost', again: 'failure.retry' };

/**
 * What each reason a close gives, or each code of the `err` before it, comes to, where it says not
 * to come back by itself. A reason or a code the protocol adds fails the test until it's here.
 */
const ENDS: Readonly<Record<string, StayOutcome>> = {
	left: { kind: 'home', ended: 'room.left' },
	room_full: { kind: 'home', ended: 'room.fullNow' },
	audience_full: { kind: 'home', ended: 'room.audienceFull' },
	too_many_connections: { kind: 'stopped', text: 'room.noPlace', again: 'failure.retry' },
	servers_full: { kind: 'stopped', text: 'room.serversFull', again: 'failure.retry' },
	// A ticket opens one socket, and "Try again" asks for a new one.
	ticket_used: LOST,
	kicked: { kind: 'home', ended: 'room.blocked' },
	removed: { kind: 'home', ended: 'room.removed' },
	not_member: LOST,
	replaced: {
		kind: 'stopped',
		title: 'room.replaced',
		text: 'room.pausedHere',
		again: 'room.playHere',
	},
	live_timeout: { kind: 'stopped', text: 'door.timedOut', again: 'failure.retry' },
	not_live: LOST,
	expired: { kind: 'home', ended: 'room.gone' },
	// A move's close that came without the `moved` that names where: the room left sends it again.
	moved: LOST,
	maintenance: { kind: 'maintenance' },
};

/** Each close that says not to come back by itself, as its code and one of its reasons. */
const STOPPING_CLOSES = (Object.keys(CLOSE_CODES).map(Number) as CloseCode[])
	.filter((code) => !CLOSE_CODES[code].reconnect)
	.flatMap((code) => CLOSE_CODES[code].reasons.map((reason) => [code, reason] as const));

/** Each `err` code that says not to come back by itself. */
const STOPPING_ERRORS = (Object.keys(SOCKET_ERROR_CODES) as SocketErrorCode[]).filter(
	(code) => !SOCKET_ERROR_CODES[code].reconnect,
);

describe('a stay that won’t open its room again by itself', () => {
	/** A player in their own room, whose socket the server then ends as `end` does. */
	async function ended(end: (socket: ReturnType<ReturnType<typeof fakeSockets>['last']>) => void) {
		const setup = setUp();
		const { socket, connection } = await welcomed(setup.rooms, setup.sockets);
		end(socket);
		if (connection.state.phase !== 'out') throw new Error('The stay isn’t over');
		return { ...setup, connection, outcome: stayEnd(connection.state.exit) };
	}

	/** Where the rooms stand after a stay that ended so. */
	function expectRooms(rooms: Rooms, outcome: StayOutcome | undefined, steps: readonly Step[]) {
		if (outcome?.kind === 'home') {
			expect(rooms.state).toEqual({ kind: 'finding', way: 'mine', back: outcome.ended });
		} else {
			expect(rooms.state.kind).toBe('room');
		}
		expect(steps).toHaveLength(outcome?.kind === 'maintenance' ? 1 : 0);
	}

	it.each(STOPPING_CLOSES)('says its own after a close with %i, %s', async (code, reason) => {
		const { rooms, steps, outcome } = await ended((socket) => socket.close(code, reason));
		expect(ENDS[reason]).toBeDefined();
		expect(outcome).toEqual(ENDS[reason]);
		expectRooms(rooms, outcome, steps);
	});

	it.each(STOPPING_ERRORS)('says its own after an err with %s', async (code) => {
		const { rooms, steps, outcome } = await ended((socket) => {
			socket.receive({ t: 'err', code });
			socket.close(1006, '');
		});
		expect(ENDS[code]).toBeDefined();
		expect(outcome).toEqual(ENDS[code]);
		expectRooms(rooms, outcome, steps);
	});

	it.each([
		['room_full', 'room.fullNow'],
		['audience_full', 'room.audienceFull'],
	] as const)(
		'takes the player home when the room has no place for them: %s',
		async (reason, back) => {
			const { rooms, sockets } = setUp({ linked: ROOM.code });
			await settle();
			const socket = sockets.last();
			socket.open();
			socket.receive({ t: 'err', code: reason });
			socket.close(4003, reason);
			expect(rooms.state).toEqual({ kind: 'finding', way: 'mine', back });
			expect(addressedRoom(rooms.state)).toBeUndefined();
		},
	);

	it('keeps a room whose first entry found the servers full, and its "Try again" gets in', async () => {
		const { rooms, sockets, server } = setUp();
		await settle();
		const connection = rooms.state.kind === 'room' ? rooms.state.connection : undefined;
		if (!connection) throw new Error('Not in the room');
		sockets.last().open();
		sockets.last().receive({ t: 'err', code: 'servers_full' });
		sockets.last().close(4003, 'servers_full');
		expect(connection.state.phase === 'out' && stayEnd(connection.state.exit)).toEqual({
			kind: 'stopped',
			text: 'room.serversFull',
			again: 'failure.retry',
		});
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE, connection });
		const tickets = ticketsOf(server);
		connection.retry();
		await settle();
		expect(ticketsOf(server)).toBe(tickets + 1);
		expect(server.waysIn()).toEqual([ROOMS]);
		sockets.last().open();
		sockets.last().receive(WELCOME);
		expect(connection.state.phase).toBe('in');
	});

	it('says the door’s time ran out, and its "Try again" meets the door again', async () => {
		const { rooms, sockets } = setUp({ linked: ROOM.code });
		await settle();
		const connection = rooms.state.kind === 'room' ? rooms.state.connection : undefined;
		if (!connection) throw new Error('Not in the room');
		sockets.last().open();
		sockets.last().receive({ t: 'live', streamers: ['Sol'] });
		sockets.last().close(4011, 'live_timeout');
		expect(connection.state.phase === 'out' && stayEnd(connection.state.exit)).toEqual({
			kind: 'stopped',
			text: 'door.timedOut',
			again: 'failure.retry',
		});
		expect(rooms.state).toMatchObject({ kind: 'room', connection });
		connection.retry();
		await settle();
		sockets.last().open();
		sockets.last().receive({ t: 'live', streamers: ['Sol'] });
		expect(connection.state).toEqual({ phase: 'door', streamers: ['Sol'] });
	});

	it('takes the player home once its code finds no room, saying it’s gone', async () => {
		const { rooms, sockets, server, clock } = setUp({ linked: ROOM.code });
		const { socket } = await welcomed(rooms, sockets);
		server.answer(BY_CODE, failed(404, 'room_not_found'));
		socket.close(1006, '');
		const stillThere = () => rooms.state.kind === 'room' && rooms.state.room.roomId === ROOM.roomId;
		// Every try fails before its welcome, until one asks whether the code still finds the room.
		for (let tries = 0; tries < 10 && stillThere(); tries += 1) {
			clock.advance(RECONNECT_BACKOFF.maxMs);
			await settle();
			if (stillThere()) sockets.last().close(1006, '');
		}
		expect(server.waysIn()).toEqual([BY_CODE, BY_CODE, ROOMS]);
		expect(rooms.state).toMatchObject({ way: 'mine', back: 'room.gone' });
	});

	it('shows the maintenance screen, whose "Try again" opens the room again', async () => {
		const { rooms, steps, server, sockets, connection } = await ended((socket) =>
			socket.close(4013, 'maintenance'),
		);
		const tickets = ticketsOf(server);
		let tried = false;
		const trying = Promise.resolve(steps[0]?.()).then(() => {
			tried = true;
		});
		expect(connection.state).toEqual({ phase: 'connecting' });
		await settle();
		expect(ticketsOf(server)).toBe(tickets + 1);
		// The screen waits on the try, which isn't over until the room answers.
		expect(tried).toBe(false);
		const socket = sockets.last();
		socket.open();
		socket.receive(WELCOME);
		await trying;
		expect(connection.state.phase).toBe('in');
		expect(rooms.state).toMatchObject({ kind: 'room', connection });
	});

	it('keeps the maintenance screen trying until the room meets the maintenance again', async () => {
		const { steps, sockets, connection } = await ended((socket) =>
			socket.close(4013, 'maintenance'),
		);
		let tried = false;
		const trying = Promise.resolve(steps[0]?.()).then(() => {
			tried = true;
		});
		await settle();
		expect(tried).toBe(false);
		sockets.last().open();
		sockets.last().close(4013, 'maintenance');
		await trying;
		expect(connection.state).toMatchObject({ phase: 'out' });
		// Its screen asks for the next "Try again", once.
		expect(steps).toHaveLength(2);
	});

	it('opens nothing again from the maintenance screen once the session ended', async () => {
		const { rooms, steps, session, server, connection } = await ended((socket) =>
			socket.close(4013, 'maintenance'),
		);
		session.logOut();
		const calls = server.calls.length;
		const phases: string[] = [];
		connection.subscribe((state) => phases.push(state.phase));
		await steps[0]?.();
		await settle();
		expect(rooms.state).toEqual({ kind: 'waiting' });
		expect(phases).toEqual(['out']);
		expect(server.calls).toHaveLength(calls);
	});
});

describe('stayEnd', () => {
	it('says why where the player can try again, and nothing where the session ended the stay', () => {
		for (const text of ['failure.offline', 'failure.unexpected', 'failure.wait'] as const) {
			expect(
				stayEnd({ why: 'failed', failure: { kind: 'note', text, retry: text !== 'failure.wait' } }),
			).toEqual({ kind: 'stopped', text, again: 'failure.retry' });
		}
		expect(stayEnd({ why: 'failed', failure: { kind: 'maintenance' } })).toEqual({
			kind: 'maintenance',
		});
		expect(stayEnd({ why: 'gone' })).toEqual({ kind: 'home', ended: 'room.gone' });
		expect(stayEnd({ why: 'closed', reason: 'kicked' })).toEqual({
			kind: 'home',
			ended: 'room.blocked',
		});
		// A reason this app doesn't know can work again.
		expect(stayEnd({ why: 'closed', reason: 'constructor', code: 4999 })).toEqual(LOST);
		// The player's own leave here ends the stay before its connection says so: only a normal close
		// from the room, as they leave from another tab or device, comes this way.
		expect(stayEnd({ why: 'left' })).toEqual({ kind: 'home', ended: 'room.left' });
		expect(stayEnd({ why: 'signed_out' })).toBeUndefined();
	});
});

describe('a session that ends', () => {
	it('ends the stay, and the player waits to sign in again', async () => {
		const { rooms, sockets, session } = setUp();
		const { socket, connection } = await welcomed(rooms, sockets);
		session.logOut();
		expect(socket.closedWith).toBe(1000);
		expect(connection.state.phase).toBe('out');
		expect(rooms.state).toEqual({ kind: 'waiting' });
	});

	it('drops the way in on its way', async () => {
		const { rooms, session, sockets } = setUp();
		expect(rooms.state).toEqual({ kind: 'finding', way: 'mine' });
		session.logOut();
		await settle();
		expect(rooms.state).toEqual({ kind: 'waiting' });
		expect(sockets.opened).toEqual([]);
	});

	it('takes the player out of no room too, to wait to sign in again', async () => {
		const server = fakeServer();
		server.answer(ROOMS, failed(503, 'servers_full'));
		const { rooms, session } = setUp({ server });
		await settle();
		session.logOut();
		expect(rooms.state).toEqual({ kind: 'waiting' });
	});
});

describe('a suspended account', () => {
	const UNTIL = NOW + 24 * HOUR * 1000;
	const BAN = { until: UNTIL, reason: 'drawing' } as const;
	const banned = (ban: object = BAN): Answer => ({
		status: 403,
		body: { error: 'banned', ...ban },
	});
	const SUSPENDED: RoomsState = { kind: 'suspended', ban: BAN };

	it('shows the suspended screen instead of the player’s own room, and asks nothing again', async () => {
		const server = fakeServer();
		server.answer(ROOMS, banned());
		const { rooms, clock } = setUp({ server });
		await settle();
		expect(rooms.state).toEqual(SUSPENDED);
		expect(addressedRoom(rooms.state)).toBeUndefined();
		clock.advance(48 * HOUR * 1000);
		await rooms.retry();
		await rooms.join('kmrt');
		await settle();
		expect(server.waysIn()).toEqual([ROOMS]);
		expect(rooms.state).toEqual(SUSPENDED);
	});

	it('carries a suspension for good, and one whose reason this app doesn’t know', async () => {
		const server = fakeServer();
		server.answer(ROOMS, banned({ until: null, reason: 'spam' }));
		const { rooms } = setUp({ server });
		await settle();
		expect(rooms.state).toEqual({ kind: 'suspended', ban: { until: null, reason: 'other' } });
	});

	it('shows it instead of a public room at the start, rather than the player’s own', async () => {
		const server = fakeServer();
		server.answer(ROOMS, banned());
		const { rooms } = setUp({ server, startPublic: () => true });
		await settle();
		expect(server.waysIn()).toEqual([ROOMS]);
		expect(rooms.state).toEqual(SUSPENDED);
	});

	it('shows it instead of the Activity’s room', async () => {
		const server = fakeServer();
		server.answer(ACTIVITY, banned());
		const { rooms } = setUp({ server, activity: INSTANCE });
		await settle();
		expect(server.waysIn()).toEqual([ACTIVITY]);
		expect(rooms.state).toEqual(SUSPENDED);
	});

	it('shows it where a link’s room is found but its ticket refused, without a second ticket', async () => {
		const server = fakeServer();
		const { rooms, clock } = setUp({ server, linked: ROOM.code });
		const ticket = `/api/rooms/${ROOM.roomId}/ticket`;
		server.answer(ticket, banned());
		await settle();
		await settle();
		expect(rooms.state).toEqual(SUSPENDED);
		clock.advance(60_000);
		await settle();
		expect(ticketsOf(server)).toBe(1);
		expect(server.waysIn()).toEqual([BY_CODE]);
	});

	it('takes the player out of the room where a reconnection’s ticket is refused', async () => {
		const server = fakeServer();
		const { rooms, sockets, clock } = setUp({ server });
		const { socket, connection } = await welcomed(rooms, sockets);
		server.answer(`/api/rooms/${MINE.roomId}/ticket`, banned());
		socket.close(1006, '');
		clock.advance(RECONNECT_BACKOFF.maxMs);
		await settle();
		expect(connection.state).toEqual({ phase: 'out', exit: { why: 'banned', ban: BAN } });
		expect(rooms.state).toEqual(SUSPENDED);
		clock.advance(60_000);
		await settle();
		expect(ticketsOf(server)).toBe(2);
		expect(server.waysIn()).toEqual([ROOMS]);
	});

	it('takes the player out of the room where a way they ask for in it meets it', async () => {
		const server = fakeServer();
		const { rooms, sockets } = setUp({ server });
		const { socket, connection } = await welcomed(rooms, sockets);
		server.answer(ROOMS, banned());
		await expect(rooms.findPublic()).resolves.toEqual({ suspended: BAN });
		expect(socket.closedWith).toBe(NORMAL_CLOSE);
		expect(connection.state.phase).toBe('out');
		expect(rooms.state).toEqual(SUSPENDED);
	});

	it('ends with the session, for the next player to get in', async () => {
		const server = fakeServer();
		server.answer(ROOMS, banned());
		const { rooms, session } = setUp({ server });
		await settle();
		expect(rooms.state).toEqual(SUSPENDED);
		session.logOut();
		expect(rooms.state).toEqual({ kind: 'waiting' });
	});

	it('drops a suspension that answers once the session that asked ended', async () => {
		const server = fakeServer();
		server.answer(ROOMS, banned());
		const { rooms, session } = setUp({ server });
		session.logOut();
		await settle();
		expect(rooms.state).toEqual({ kind: 'waiting' });
	});

	it('never shows a suspension that answers once another player signed in on the device', async () => {
		const server = fakeServer();
		let answer = (): void => {};
		const held = new Promise<void>((resolve) => (answer = resolve));
		// A public room asked for, held until the test answers it as banned.
		const fetch: Fetch = async (path, request) => {
			if (path !== ROOMS || !request.body?.includes('"public":true')) {
				return server.fetch(path, request);
			}
			await held;
			return { status: 403, text: async () => JSON.stringify({ error: 'banned', ...BAN }) };
		};
		const { rooms, session, sockets } = setUp({ server: { ...server, fetch } });
		await welcomed(rooms, sockets);
		const looked = rooms.findPublic();
		session.logOut();
		const sol = { id: 'p-9c1d2e3f', name: 'Sol' };
		server.answer(GUEST, {
			status: 200,
			body: { session: sessionToken(true, sol), user: { ...USER, ...sol } },
		});
		await session.replaceWith(signInAsGuest('Sol'));
		const { socket } = await welcomed(rooms, sockets);
		answer();
		await expect(looked).resolves.toEqual({ suspended: BAN });
		expect(rooms.state).toMatchObject({ kind: 'room', room: MINE });
		expect(socket.closedWith).toBeUndefined();
	});

	it('is what a stay whose ticket met it comes to', () => {
		expect(stayEnd({ why: 'banned', ban: BAN })).toEqual({ kind: 'suspended', ban: BAN });
	});
});

describe('addressedRoom', () => {
	it('is the room the player is in, or gets into or waits for by its code', async () => {
		const linked = setUp({ saved: 'none', linked: ROOM.code });
		expect(addressedRoom(linked.rooms.state)).toBe(ROOM.code);
		expect(addressedRoom({ kind: 'finding', way: 'code', code: ROOM.code })).toBe(ROOM.code);
		const { rooms, sockets } = setUp();
		await welcomed(rooms, sockets);
		expect(addressedRoom(rooms.state)).toBe(MINE.code);
	});

	it('is none where home couldn’t come, or on the way into a room with no code', () => {
		expect(addressedRoom({ kind: 'failed', failure: 'room.serversFull' })).toBeUndefined();
		expect(addressedRoom({ kind: 'failed', failure: 'room.notFound' })).toBeUndefined();
		expect(addressedRoom({ kind: 'waiting' })).toBeUndefined();
		expect(addressedRoom({ kind: 'finding', way: 'mine' })).toBeUndefined();
		expect(addressedRoom({ kind: 'finding', way: 'mine', back: 'room.gone' })).toBeUndefined();
		expect(addressedRoom({ kind: 'finding', way: 'activity' })).toBeUndefined();
	});
});
