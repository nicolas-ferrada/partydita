import {
	acceptInvite,
	ACTION_ID_MIN_LENGTH,
	ACTION_TIMEOUT_MS,
	CLOSE_CODES,
	CONSENT_VERSION,
	HEARTBEAT_ANSWER_MS,
	HEARTBEAT_INTERVAL_MS,
	moveToAudience,
	NORMAL_CLOSE,
	OPENING_STEP_MS,
	OVERDUE_NUDGE,
	readBlob,
	RECONNECT_BACKOFF,
	renameInRoom,
	reportPlayer,
	roomSocketPath,
	takeSeat,
	transferHost,
	type ActMessage,
	type CloseCode,
	type GameState,
	type Moment,
	type RoomRef,
	type RoomView,
	type ServerMessage,
	type Welcome,
} from '@partydita/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiClient, type Fetch } from '../api/client';
import { createSession, type SessionOptions } from '../session/session';
import type { Timers } from '../timers';
import type { ActionOutcome } from './actions';
import { CLOCK_PINGS } from './clock';
import { createRoomConnection, RESOLVE_AFTER_FAILURES } from './connection';
import { snapshotOf } from './snapshot';
import type { OpenSocket } from './socket';
import type { RoomConnectionState } from './state';

const NOW = Date.UTC(2026, 10, 8, 12);
const HOUR = 60 * 60;
const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const ROOM_ID = 'room-8c1f2e';
const CODE = 'QX7P';
const ROOM: RoomRef = { roomId: ROOM_ID, code: CODE };
const TICKET = `/api/rooms/${ROOM_ID}/ticket`;
const BY_CODE = `/api/rooms/by-code/${CODE}`;
const REFRESH = '/api/auth/refresh';
const { firstMs, maxMs } = RECONNECT_BACKOFF;

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** A session token whose `exp` is `hoursLeft` from NOW. */
function sessionToken(hoursLeft: number): string {
	const payload = {
		aud: 'session',
		sub: LUNA,
		name: 'Luna',
		kind: 'guest',
		consent: CONSENT_VERSION,
		exp: NOW / 1000 + hoursLeft * HOUR,
	};
	return `${base64url('{"alg":"HS256"}')}.${base64url(JSON.stringify(payload))}.c2ln`;
}

/** Timers that run only when the test moves the time on, each at the time it's due. */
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
	const next = (until: number) =>
		[...due].filter(([, timer]) => timer.at <= until).sort(([, a], [, b]) => a.at - b.at)[0];
	return {
		timers,
		now: () => now,
		/** Moves the time on, running each timer as its time comes, or at once if it's overdue. */
		advance(ms: number) {
			const until = now + ms;
			for (let found = next(until); found; found = next(until)) {
				const [id, timer] = found;
				due.delete(id);
				now = Math.max(now, timer.at);
				timer.run();
			}
			now = until;
		},
		/** The device sleeps: the time moves on, and the timers run late, on the next advance. */
		sleep(ms: number) {
			now += ms;
		},
	};
}

interface Answer {
	readonly status: number;
	readonly body?: unknown;
}

/**
 * A server that answers each path's calls with the answers queued for it, in order, and otherwise
 * with a new ticket, the room by its code, or a renewed session. An answer that throws stands for
 * no connection.
 */
function fakeServer() {
	const calls: string[] = [];
	const queues = new Map<string, (() => Answer | Promise<Answer>)[]>();
	let tickets = 0;
	const usual = (path: string): Answer => {
		if (path === TICKET) return { status: 200, body: { ticket: `tkt-${++tickets}` } };
		if (path === BY_CODE) return { status: 200, body: ROOM };
		if (path === REFRESH) {
			const user = {
				id: LUNA,
				name: 'Luna',
				kind: 'guest',
				avatar: null,
				character: null,
				level: 1,
			};
			return { status: 200, body: { session: sessionToken(24), user } };
		}
		return { status: 404, body: { error: 'not_found' } };
	};
	const fetch: Fetch = async (path) => {
		calls.push(path);
		const queued = queues.get(path)?.shift();
		const { status, body } = queued ? await queued() : usual(path);
		return { status, text: async () => (body === undefined ? '' : JSON.stringify(body)) };
	};
	return {
		calls,
		fetch,
		/** Queues answers for `path`'s next calls. */
		answer(path: string, ...answers: (Answer | (() => Answer | Promise<Answer>))[]) {
			const queue = queues.get(path) ?? [];
			for (const answer of answers) {
				queue.push(typeof answer === 'function' ? answer : () => answer);
			}
			queues.set(path, queue);
		},
		/** How many calls went to `path`. */
		callsTo: (path: string) => calls.filter((call) => call === path).length,
	};
}

/** Sockets the test opens, answers and closes as the server would. */
function fakeSockets() {
	const opened: {
		readonly path: string;
		/** The text of each frame sent. */
		readonly frames: string[];
		/** How the app closed it: a code, null for none, or undefined while it hasn't. */
		closedWith: number | null | undefined;
		open(): void;
		receive(message: object | string): void;
		close(code: number, reason?: string): void;
	}[] = [];
	const openSocket: OpenSocket = (path, events) => {
		const socket = {
			path,
			frames: [] as string[],
			closedWith: undefined as number | null | undefined,
			open: () => events.open(),
			receive: (message: object | string) =>
				events.message(typeof message === 'string' ? message : JSON.stringify(message)),
			close: (code: number, reason = '') => events.close(code, reason),
		};
		opened.push(socket);
		return {
			send: (text) => socket.frames.push(text),
			close: (code) => {
				socket.closedWith = code ?? null;
			},
		};
	};
	return {
		opened,
		openSocket,
		last() {
			const socket = opened.at(-1);
			if (!socket) throw new Error('No socket was opened');
			return socket;
		},
	};
}

function view(seq: number, changes: Partial<RoomView> = {}): RoomView {
	return {
		id: ROOM_ID,
		code: CODE,
		seq,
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
			{
				id: SOL,
				name: 'Sol',
				role: 'player',
				platform: 'discord',
				avatar: null,
				character: null,
				level: 3,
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
			seats: 10,
			hostPicks: false,
		},
		...changes,
	};
}

function welcome(seq = 5, changes: Partial<Welcome> = {}): Welcome {
	return {
		t: 'welcome',
		you: LUNA,
		seq,
		serverTime: 1_793_551_000_000,
		view: view(seq),
		private: null,
		online: [LUNA, SOL],
		walks: { [SOL]: { pos: [1, 2], at: 1_793_550_999_000 } },
		...changes,
	};
}

const state = (seq: number, changes: Partial<RoomView> = {}) => ({
	t: 'state',
	seq,
	cid: null,
	by: null,
	events: [],
	view: view(seq, changes),
});

/** Lets the calls on their way settle. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

interface SetUpOptions {
	/** How long the session kept on the device has before its `exp`, or null for none. */
	readonly hoursLeft?: number | null;
	readonly random?: () => number;
	readonly server?: ReturnType<typeof fakeServer>;
	/** Opens the sockets in place of `sockets`, the fake ones the test drives. */
	readonly openSocket?: OpenSocket;
	/** Sees each error the session's calls fail with. */
	readonly onError?: (error: unknown) => void;
	/** The page last had the player in the room's audience, as before a reload. */
	readonly audience?: boolean;
	/** Whether the player's streamer mode is on, as each try reads it. */
	readonly live?: () => boolean;
	/** The source of the link that brought the player. */
	readonly from?: string;
	/** The ticket the way into the room brought. */
	readonly ticket?: string;
}

/** A connection to ROOM, and everything the test drives it with. */
async function setUp({
	hoursLeft = 24,
	random = () => 0,
	server = fakeServer(),
	openSocket,
	onError,
	audience,
	live,
	from,
	ticket,
}: SetUpOptions = {}) {
	const clock = fakeClock();
	const sockets = fakeSockets();
	let kept = hoursLeft === null ? undefined : sessionToken(hoursLeft);
	const identity: SessionOptions['identity'] = {
		available: true,
		savedSession: () => kept,
		saveSession: (token) => {
			kept = token;
			return true;
		},
		forgetSession: () => {
			kept = undefined;
		},
	};
	const session = createSession({
		api: createApiClient(server.fetch),
		identity,
		now: () => NOW,
	});
	const watched: typeof session = {
		...session,
		get state() {
			return session.state;
		},
		send: (request) =>
			session.send(request).catch((error: unknown) => {
				onError?.(error);
				throw error;
			}),
	};
	const connection = createRoomConnection({
		room: ROOM,
		session: watched,
		platform: 'discord-mobile',
		openSocket: openSocket ?? sockets.openSocket,
		timers: clock.timers,
		now: clock.now,
		random,
		...(audience === undefined ? {} : { audience }),
		...(live === undefined ? {} : { live }),
		from,
		ticket,
	});
	const states: RoomConnectionState[] = [];
	connection.subscribe((value) => states.push(value));
	const messages: ServerMessage[] = [];
	connection.onMessage((message) => messages.push(message));
	await settle();
	return {
		clock,
		server,
		sockets,
		connection,
		states,
		messages,
		/** Opens the last socket, and the room welcomes it. */
		enter(message: Welcome = welcome()) {
			sockets.last().open();
			sockets.last().receive(message);
		},
		/** Moves the time on, and lets what that sets off settle. */
		async advance(ms: number) {
			clock.advance(ms);
			await settle();
		},
	};
}

/** The text of each frame a socket sent, but the clock's pings, which follow every welcome. */
const framesOf = (socket: { readonly frames: readonly string[] }): string[] =>
	socket.frames.filter((frame) => !frame.startsWith('{"t":"ping"'));

/** The messages a socket sent, but the clock's pings. */
const sent = (socket: { readonly frames: readonly string[] }): unknown[] =>
	framesOf(socket).map((frame) => JSON.parse(frame));

/** The actions a socket sent. */
const acts = (socket: { readonly frames: readonly string[] }): ActMessage[] =>
	sent(socket).filter((message): message is ActMessage => (message as ActMessage).t === 'act');

/** The pings a socket sent. */
const pings = (socket: { readonly frames: readonly string[] }) =>
	socket.frames
		.map((frame) => JSON.parse(frame) as { t: string; cid: string })
		.filter((message) => message.t === 'ping');

/** Follows an action: `outcome` is how it went, once it has settled. */
function follow(action: Promise<ActionOutcome>) {
	const seen: { outcome?: ActionOutcome } = {};
	void action.then((outcome) => {
		seen.outcome = outcome;
	});
	return seen;
}

/** The retry of an action that got no answer. */
function retryOf(outcome: ActionOutcome): () => Promise<ActionOutcome> {
	if (outcome.ok || outcome.why === 'refused') throw new Error('Only an unanswered action retries');
	return outcome.retry;
}

describe('createRoomConnection', () => {
	describe('opening', () => {
		it("asks for a ticket, opens the room's socket with it, and is in once welcomed", async () => {
			const { server, sockets, connection, enter } = await setUp();
			expect(server.calls).toEqual([TICKET]);
			expect(sockets.opened.map((socket) => socket.path)).toEqual([
				roomSocketPath(ROOM_ID, 'tkt-1', 'discord-mobile'),
			]);
			expect(connection.state).toEqual({ phase: 'connecting' });
			enter();
			expect(connection.state).toEqual({
				phase: 'in',
				room: { you: LUNA, seq: 5, view: view(5), private: null, online: [LUNA, SOL] },
			});
			expect([...connection.walks]).toEqual([[SOL, { pos: [1, 2], at: 1_793_550_999_000 }]]);
		});

		it('opens the socket with the ticket the way in brought, asking for none, and asks for its own on every try after', async () => {
			const { server, sockets, connection, advance, enter } = await setUp({
				hoursLeft: 1,
				ticket: 'given',
			});
			expect(server.calls).toEqual([]);
			expect(sockets.opened.map((socket) => socket.path)).toEqual([
				roomSocketPath(ROOM_ID, 'given', 'discord-mobile'),
			]);
			enter();
			expect(connection.state.phase).toBe('in');
			sockets.last().close(1006);
			await advance(firstMs);
			expect(server.calls).toEqual([REFRESH, TICKET]);
			expect(sockets.last().path).toBe(roomSocketPath(ROOM_ID, 'tkt-1', 'discord-mobile'));
		});

		it('asks for a ticket of its own where the given one’s socket never opened', async () => {
			const { server, sockets, advance } = await setUp({ ticket: 'given' });
			await advance(OPENING_STEP_MS);
			expect(sockets.opened[0]?.closedWith).toBeNull();
			await advance(firstMs * 2);
			expect(server.calls).toEqual([TICKET]);
			expect(sockets.last().path).toBe(roomSocketPath(ROOM_ID, 'tkt-1', 'discord-mobile'));
		});

		it('renews the session first when less than the margin is left before its exp', async () => {
			const near = await setUp({ hoursLeft: 1 });
			expect(near.server.calls).toEqual([REFRESH, TICKET]);
			const far = await setUp({ hoursLeft: 13 });
			expect(far.server.calls).toEqual([TICKET]);
		});

		it('tries again when getting the ticket takes longer than its step', async () => {
			const server = fakeServer();
			server.answer(TICKET, () => new Promise<Answer>(() => {}));
			const { sockets, connection, advance } = await setUp({ server });
			await advance(OPENING_STEP_MS - 1);
			expect(server.callsTo(TICKET)).toBe(1);
			await advance(1);
			await advance(firstMs * 2);
			expect(server.callsTo(TICKET)).toBe(2);
			expect(sockets.opened).toHaveLength(1);
			expect(connection.state).toEqual({ phase: 'connecting' });
		});

		it('tries again with a new ticket when the socket takes too long to open', async () => {
			const { server, sockets, advance } = await setUp();
			await advance(OPENING_STEP_MS);
			expect(sockets.opened[0]?.closedWith).toBeNull();
			await advance(firstMs * 2);
			expect(server.callsTo(TICKET)).toBe(2);
			expect(sockets.last().path).toBe(roomSocketPath(ROOM_ID, 'tkt-2', 'discord-mobile'));
		});

		it('tries again when the first message takes too long', async () => {
			const { server, sockets, advance } = await setUp();
			await advance(OPENING_STEP_MS - 1);
			sockets.last().open();
			await advance(OPENING_STEP_MS - 1);
			expect(sockets.last().closedWith).toBeUndefined();
			await advance(1);
			expect(sockets.last().closedWith).toBeNull();
			await advance(firstMs * 2);
			expect(server.callsTo(TICKET)).toBe(2);
		});

		it('tries again when the socket refuses to open', async () => {
			let refusals = 0;
			const sockets = fakeSockets();
			const { server, connection, advance } = await setUp({
				openSocket: (path, events) => {
					refusals += 1;
					if (refusals === 1) throw new Error(`The address ${path} is invalid`);
					return sockets.openSocket(path, events);
				},
			});
			expect(connection.state).toEqual({ phase: 'connecting' });
			await advance(firstMs * 2);
			expect(server.callsTo(TICKET)).toBe(2);
			expect(sockets.opened).toHaveLength(1);
		});
	});

	describe('the door of a room where someone streams', () => {
		/** The joins a socket sent. */
		const joins = (socket: { readonly frames: readonly string[] }) =>
			sent(socket).filter((message) => (message as { t: string }).t === 'join');

		it('waits there for the player, past the opening’s step, sending nothing', async () => {
			const { sockets, connection, advance } = await setUp();
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol', 'Caro'] });
			expect(connection.state).toEqual({ phase: 'door', streamers: ['Sol', 'Caro'] });
			await advance(OPENING_STEP_MS);
			expect(connection.state.phase).toBe('door');
			expect(joins(sockets.last())).toEqual([]);
			expect(sockets.last().closedWith).toBeUndefined();
		});

		it('sends join once on "Join", and is getting in until the welcome', async () => {
			const { sockets, connection } = await setUp();
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			connection.join();
			connection.join();
			expect(joins(sockets.last())).toEqual([{ t: 'join' }]);
			expect(connection.state).toEqual({ phase: 'connecting' });
			sockets.last().receive(welcome());
			expect(connection.state.phase).toBe('in');
			connection.join();
			expect(joins(sockets.last())).toHaveLength(1);
		});

		it('joins nothing away from the door', async () => {
			const { sockets, connection, enter } = await setUp();
			connection.join();
			enter();
			connection.join();
			expect(joins(sockets.last())).toEqual([]);
			expect(connection.state.phase).toBe('in');
		});

		it('tries again when the welcome after "Join" takes longer than its step, and goes in by itself', async () => {
			const { server, sockets, connection, states, advance } = await setUp();
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			connection.join();
			await advance(OPENING_STEP_MS - 1);
			expect(sockets.last().closedWith).toBeUndefined();
			await advance(1);
			expect(sockets.last().closedWith).toBeNull();
			await advance(firstMs * 2);
			expect(server.callsTo(TICKET)).toBe(2);
			const shown = states.length;
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			expect(joins(sockets.last())).toEqual([{ t: 'join' }]);
			expect(states.slice(shown)).toEqual([]);
			sockets.last().receive(welcome());
			expect(connection.state.phase).toBe('in');
		});

		it('goes through it by itself, showing nothing, when it comes again after "Join"', async () => {
			const { sockets, connection, states, advance } = await setUp();
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			connection.join();
			sockets.last().receive(welcome());
			// Away too long, a member is a newcomer again.
			sockets.last().close(4000, 'away');
			expect(connection.state.phase).toBe('reconnecting');
			await advance(firstMs);
			const shown = states.length;
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			expect(joins(sockets.last())).toEqual([{ t: 'join' }]);
			expect(states.slice(shown)).toEqual([]);
			expect(connection.state.phase).toBe('reconnecting');
			sockets.last().receive(welcome(9));
			expect(connection.state).toMatchObject({ phase: 'in', room: { seq: 9 } });
		});

		it('asks again when it comes again to a player who never said yes', async () => {
			const { sockets, connection, advance, enter } = await setUp();
			enter();
			sockets.last().close(4000, 'away');
			await advance(firstMs);
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			expect(connection.state).toEqual({ phase: 'door', streamers: ['Sol'] });
			expect(joins(sockets.last())).toEqual([]);
		});

		it('leaves on "Go back" with nothing else sent', async () => {
			const { server, sockets, connection, advance } = await setUp();
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			connection.leave();
			expect(sent(sockets.last())).toEqual([]);
			expect(sockets.last().closedWith).toBe(1000);
			expect(connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
			await advance(maxMs * 2);
			expect(server.callsTo(TICKET)).toBe(1);
		});

		it('asks again in a new stay, after a yes in the one before', async () => {
			const before = await setUp();
			before.sockets.last().open();
			before.sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			before.connection.join();
			before.connection.leave();
			const { sockets, connection } = await setUp();
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			expect(connection.state).toEqual({ phase: 'door', streamers: ['Sol'] });
			expect(joins(sockets.last())).toEqual([]);
		});

		it('ends the stay when its time runs out, and "Try again" meets it again', async () => {
			const { server, sockets, connection, advance } = await setUp();
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			sockets.last().close(4011, 'live_timeout');
			expect(connection.state).toEqual({
				phase: 'out',
				exit: { why: 'closed', reason: 'live_timeout', code: 4011 },
			});
			await advance(maxMs * 2);
			expect(server.callsTo(TICKET)).toBe(1);
			connection.retry();
			await settle();
			expect(server.callsTo(TICKET)).toBe(2);
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			expect(connection.state).toEqual({ phase: 'door', streamers: ['Sol'] });
			expect(joins(sockets.last())).toEqual([]);
		});
	});

	describe('the room', () => {
		it('applies each state, and a fresh welcome replaces everything', async () => {
			const { sockets, connection, enter } = await setUp();
			enter();
			sockets.last().receive(state(6, { hostId: SOL }));
			expect(connection.state).toMatchObject({
				phase: 'in',
				room: { seq: 6, view: view(6, { hostId: SOL }) },
			});
			sockets.last().receive(welcome(20, { private: { word: 'sol' }, online: [LUNA], walks: {} }));
			expect(connection.state).toEqual({
				phase: 'in',
				room: { you: LUNA, seq: 20, view: view(20), private: { word: 'sol' }, online: [LUNA] },
			});
			expect(connection.walks.size).toBe(0);
			expect(sent(sockets.last())).toEqual([]);
		});

		it('applies a state that skips a seq, and asks once for a fresh welcome', async () => {
			const { sockets, connection, enter } = await setUp();
			enter();
			sockets.last().receive(state(8));
			expect(connection.state).toMatchObject({ phase: 'in', room: { seq: 8, view: view(8) } });
			sockets.last().receive(state(10));
			expect(sent(sockets.last())).toEqual([{ t: 'hello' }]);
			sockets.last().receive(welcome(10));
			sockets.last().receive(state(12));
			expect(sent(sockets.last())).toEqual([{ t: 'hello' }, { t: 'hello' }]);
		});

		it('ignores a state the room already has', async () => {
			const { sockets, connection, states, enter } = await setUp();
			enter();
			const before = states.length;
			sockets.last().receive(state(5, { hostId: SOL }));
			expect(states).toHaveLength(before);
			expect(connection.state).toMatchObject({ room: { view: view(5) } });
		});

		it('keeps the private view, who is online and the walks of those here', async () => {
			const { sockets, connection, messages, enter } = await setUp();
			enter();
			sockets.last().receive({ t: 'private', seq: 5, data: { word: 'luna' } });
			sockets.last().receive({ t: 'walk', id: 'p-beto', pos: [3, 4], to: [5, 6] });
			sockets.last().receive({ t: 'walk', id: SOL, pos: [2, 2], dir: 90 });
			expect(connection.walks.get(SOL)).toMatchObject({ pos: [2, 2], dir: 90 });
			sockets.last().receive({ t: 'presence', online: [LUNA, 'p-beto'] });
			expect(connection.state).toMatchObject({
				room: { private: { word: 'luna' }, online: [LUNA, 'p-beto'] },
			});
			expect([...connection.walks.keys()]).toEqual(['p-beto']);
			expect(messages.map((message) => message.t)).toEqual([
				'welcome',
				'private',
				'walk',
				'walk',
				'presence',
			]);
		});

		it("hands on every message, a game's events included, and ignores types it doesn't know", async () => {
			const { sockets, messages, enter } = await setUp();
			enter();
			const events = [{ type: 'game_started', data: { gameId: 'impostor', players: [LUNA] } }];
			sockets.last().receive({ ...state(6), events });
			sockets.last().receive({ t: 'fx', cid: null, by: SOL, events: [{ type: 'mark' }] });
			sockets.last().receive({ t: 'newer_than_this_app' });
			expect(messages.slice(1)).toEqual([
				{ ...state(6), events },
				{ t: 'fx', cid: null, by: SOL, events: [{ type: 'mark' }] },
			]);
		});

		it('asks for a fresh welcome after a message off the shape, once', async () => {
			const { sockets, connection, enter } = await setUp();
			enter();
			sockets.last().receive('{"t":"state","seq":"six"}');
			sockets.last().receive('not json');
			expect(sent(sockets.last())).toEqual([{ t: 'hello' }]);
			expect(connection.state).toMatchObject({ phase: 'in', room: { seq: 5 } });
		});

		it("sends the player's walks in the room's shape, and only while in the room", async () => {
			const { sockets, connection, enter } = await setUp();
			expect(connection.walk({ pos: [0, 0] })).toBe(false);
			enter();
			expect(connection.walk({ pos: [1.234, -0.001], to: [2, 3] })).toBe(true);
			const notAWalk = { pos: [0, 0], to: [1, 1], dir: 3 } as unknown as { pos: [0, 0] };
			expect(connection.walk(notAWalk)).toBe(false);
			expect(sent(sockets.last())).toEqual([{ t: 'walk', pos: [1.23, 0], to: [2, 3] }]);
			sockets.last().close(1006);
			expect(connection.walk({ pos: [0, 0] })).toBe(false);
		});

		it("sends the player's moments in the room's shape, each with an id of its own", async () => {
			const { sockets, connection, enter } = await setUp();
			expect(connection.moment({ kind: 'gesture', gesture: 'wave' })).toBe(false);
			enter();
			expect(connection.moment({ kind: 'gesture', gesture: 'wave' })).toBe(true);
			expect(connection.moment({ kind: 'kick', ball: [1.234, 0], dir: 90.4, power: 0.5 })).toBe(
				true,
			);
			const notAMoment = { kind: 'phrase', phrase: 'Hi!' } as unknown as Moment;
			expect(connection.moment(notAMoment)).toBe(false);
			const moments = sent(sockets.last()) as { cid: string }[];
			expect(moments).toEqual([
				{ t: 'plaza', cid: expect.any(String), kind: 'gesture', gesture: 'wave' },
				{ t: 'plaza', cid: expect.any(String), kind: 'kick', ball: [1.23, 0], dir: 90, power: 0.5 },
			]);
			expect(moments[0]?.cid).toHaveLength(ACTION_ID_MIN_LENGTH + 1);
			expect(moments[0]?.cid).not.toBe(moments[1]?.cid);
			sockets.last().close(1006);
			expect(connection.moment({ kind: 'hit' })).toBe(false);
		});

		it('sends no moment from the room’s audience, whose moments the room refuses', async () => {
			const { sockets, connection, enter } = await setUp();
			enter(welcome(5, { audience: { points: 0 }, walks: {} }));
			expect(connection.moment({ kind: 'phrase', phrase: 'hello' })).toBe(false);
			expect(sent(sockets.last())).toEqual([]);
		});

		it('says a moment was refused, with its code, and keeps the stay', async () => {
			const { sockets, connection, states, enter, advance } = await setUp();
			enter();
			const refused = vi.fn();
			connection.moment({ kind: 'phrase', phrase: 'hello' }, refused);
			const [{ cid }] = sent(sockets.last()) as [{ cid: string }];
			const before = states.length;
			sockets.last().receive({ t: 'err', cid, code: 'rate_limited' });
			sockets.last().receive({ t: 'err', cid, code: 'rate_limited' });
			expect(refused.mock.calls).toEqual([['rate_limited']]);
			// A refusal says nothing of the socket: the stay goes on as it was.
			expect(states).toHaveLength(before);
			await advance(HEARTBEAT_INTERVAL_MS);
			expect(connection.state.phase).toBe('in');
		});

		it('forgets a moment’s refusal once its wait is over, or its socket goes', async () => {
			const { sockets, connection, enter, advance } = await setUp();
			enter();
			const late = vi.fn();
			connection.moment({ kind: 'hit' }, late);
			const [{ cid }] = sent(sockets.last()) as [{ cid: string }];
			await advance(ACTION_TIMEOUT_MS);
			sockets.last().receive({ t: 'err', cid, code: 'no_pinata' });
			expect(late).not.toHaveBeenCalled();
			const dropped = vi.fn();
			connection.moment({ kind: 'hit' }, dropped);
			const [, second] = sent(sockets.last()) as { cid: string }[];
			sockets.last().close(1006);
			sockets.last().receive({ t: 'err', cid: second?.cid, code: 'no_pinata' });
			expect(dropped).not.toHaveBeenCalled();
		});

		it("keeps the plaza's toys as the room has them, from a member's welcome on", async () => {
			const { sockets, connection, clock, enter } = await setUp();
			expect(connection.toys).toBeNull();
			const toys = { pinata: { hits: 3, of: 12 } };
			enter(welcome(5, { toys }));
			expect(connection.toys).toEqual(toys);
			sockets.last().receive({ t: 'plaza', id: SOL, kind: 'hit', hits: 4, of: 12 });
			sockets.last().receive({ t: 'plaza', id: SOL, kind: 'gesture', gesture: 'wave' });
			expect(connection.toys).toEqual({ pinata: { hits: 4, of: 12 } });
			const at = connection.clock.now();
			sockets
				.last()
				.receive({ t: 'plaza', id: LUNA, kind: 'kick', ball: [1, 2], dir: 0, power: 1 });
			expect(connection.toys?.kick).toEqual({ ball: [1, 2], dir: 0, power: 1, at });
			clock.advance(1);
			sockets.last().receive(welcome(6, { audience: { points: 0 }, walks: {} }));
			expect(connection.toys).toBeNull();
			connection.leave();
			expect(connection.toys).toBeNull();
		});

		it('hands on every moment the room passes, and ignores a kind it doesn’t know', async () => {
			const { sockets, messages, enter } = await setUp();
			enter();
			const phrase = { t: 'plaza', id: SOL, kind: 'phrase', phrase: 'good_game' };
			sockets.last().receive(phrase);
			sockets.last().receive({ t: 'plaza', id: SOL, kind: 'juggle' });
			expect(messages.slice(1)).toEqual([phrase]);
		});
	});

	describe('the heartbeat', () => {
		it('beats on the schedule, and an answer keeps the socket', async () => {
			const { sockets, connection, advance, enter } = await setUp();
			enter();
			await advance(HEARTBEAT_INTERVAL_MS);
			expect(framesOf(sockets.last())).toEqual(['{"t":"hb"}']);
			sockets.last().receive({ t: 'hb_ack' });
			await advance(HEARTBEAT_ANSWER_MS);
			expect(connection.state.phase).toBe('in');
			expect(sockets.opened).toHaveLength(1);
		});

		it('opens the room again when a beat goes unanswered', async () => {
			const { server, sockets, connection, advance, enter } = await setUp();
			enter();
			await advance(HEARTBEAT_INTERVAL_MS + HEARTBEAT_ANSWER_MS);
			expect(sockets.opened[0]?.closedWith).toBeNull();
			expect(connection.state).toMatchObject({ phase: 'reconnecting', room: { seq: 5 } });
			await advance(firstMs);
			expect(server.callsTo(TICKET)).toBe(2);
			expect(sockets.opened).toHaveLength(2);
			enter(welcome(7));
			expect(connection.state).toMatchObject({ phase: 'in', room: { seq: 7 } });
		});

		it('beats once more when the device slept through the wait, before deciding', async () => {
			const { clock, sockets, connection, advance, enter } = await setUp();
			enter();
			await advance(HEARTBEAT_INTERVAL_MS);
			clock.sleep(5 * 60_000);
			await advance(0);
			expect(connection.state.phase).toBe('in');
			expect(framesOf(sockets.last())).toEqual(['{"t":"hb"}', '{"t":"hb"}']);
			await advance(HEARTBEAT_ANSWER_MS);
			expect(connection.state.phase).toBe('reconnecting');
		});

		it('checks the socket and asks for a fresh welcome when the app comes back', async () => {
			const answered = await setUp();
			answered.enter();
			answered.connection.checkNow();
			expect(sent(answered.sockets.last())).toEqual([{ t: 'hb' }, { t: 'hello' }]);
			answered.sockets.last().receive(welcome(9));
			answered.sockets.last().receive({ t: 'hb_ack' });
			await answered.advance(HEARTBEAT_ANSWER_MS);
			expect(answered.connection.state).toMatchObject({ phase: 'in', room: { seq: 9 } });
			expect(answered.sockets.opened).toHaveLength(1);

			const unanswered = await setUp();
			unanswered.enter();
			unanswered.connection.checkNow();
			await unanswered.advance(HEARTBEAT_ANSWER_MS);
			expect(unanswered.connection.state.phase).toBe('reconnecting');
		});

		it("counts only the heartbeat's own answer when the app comes back", async () => {
			const { sockets, connection, advance, enter } = await setUp();
			enter();
			connection.checkNow();
			// Others' news, and even the fresh welcome, keep coming, but no answer to the heartbeat.
			sockets.last().receive(state(6));
			sockets.last().receive(welcome(7));
			await advance(HEARTBEAT_ANSWER_MS);
			expect(connection.state.phase).toBe('reconnecting');
			expect(sockets.opened[0]?.closedWith).toBeNull();
		});

		it("waits for the heartbeat's own answer when the app comes back while a beat waits", async () => {
			const { sockets, connection, advance, enter } = await setUp();
			enter();
			await advance(HEARTBEAT_INTERVAL_MS);
			expect(framesOf(sockets.last())).toEqual(['{"t":"hb"}']);
			connection.checkNow();
			sockets.last().receive(state(6));
			await advance(HEARTBEAT_ANSWER_MS);
			expect(connection.state.phase).toBe('reconnecting');
		});

		it('tries at once when the app comes back while it waits to open the room again', async () => {
			const { server, sockets, connection, enter } = await setUp();
			enter();
			sockets.last().close(1006);
			connection.checkNow();
			await settle();
			expect(server.callsTo(TICKET)).toBe(2);
		});
	});

	describe('reconnecting', () => {
		it('waits the backoff, doubling with each failed try, and starts over after a welcome', async () => {
			const { server, sockets, advance, enter } = await setUp();
			enter();
			sockets.last().close(1006);
			const waits = [firstMs, firstMs * 2, firstMs * 4, firstMs * 8, maxMs, maxMs];
			for (const [index, wait] of waits.entries()) {
				await advance(wait - 1);
				expect(server.callsTo(TICKET)).toBe(index + 1);
				await advance(1);
				expect(server.callsTo(TICKET)).toBe(index + 2);
				// The socket drops before its welcome: a failed try.
				sockets.last().close(1006);
			}
			await advance(maxMs);
			enter();
			sockets.last().close(1006);
			await advance(firstMs - 1);
			const tickets = server.callsTo(TICKET);
			await advance(1);
			expect(server.callsTo(TICKET)).toBe(tickets + 1);
		});

		it('adds a random part to each wait', async () => {
			const { server, sockets, advance, enter } = await setUp({ random: () => 0.5 });
			enter();
			sockets.last().close(1006);
			await advance(firstMs + RECONNECT_BACKOFF.jitterMs / 2 - 1);
			expect(server.callsTo(TICKET)).toBe(1);
			await advance(1);
			expect(server.callsTo(TICKET)).toBe(2);
		});

		it('opens the room again after each close that says to', async () => {
			const again = (Object.keys(CLOSE_CODES).map(Number) as CloseCode[]).filter(
				(code) => CLOSE_CODES[code].reconnect,
			);
			for (const code of [...again, 4999]) {
				const { server, sockets, connection, advance, enter } = await setUp();
				enter();
				sockets.last().close(code);
				expect(connection.state.phase).toBe('reconnecting');
				await advance(firstMs);
				expect(server.callsTo(TICKET)).toBe(2);
			}
		});

		it('stops after each close that says not to, with its reason', async () => {
			const stops = (Object.keys(CLOSE_CODES).map(Number) as CloseCode[]).filter(
				(code) => !CLOSE_CODES[code].reconnect,
			);
			for (const code of stops) {
				for (const reason of CLOSE_CODES[code].reasons) {
					const { server, sockets, connection, advance, enter } = await setUp();
					enter();
					sockets.last().close(code, reason);
					expect(connection.state.phase).toBe('out');
					if (code === NORMAL_CLOSE) {
						expect(connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
					} else if (reason === 'expired') {
						expect(connection.state).toEqual({ phase: 'out', exit: { why: 'gone' } });
					} else if (reason === 'maintenance') {
						expect(connection.state).toEqual({
							phase: 'out',
							exit: { why: 'failed', failure: { kind: 'maintenance' } },
						});
					} else {
						expect(connection.state).toEqual({
							phase: 'out',
							exit: { why: 'closed', reason, code },
						});
					}
					expect(connection.walks.size).toBe(0);
					await advance(60_000);
					expect(server.callsTo(TICKET)).toBe(1);
				}
			}
		});

		it('stops after an err that says why, even when the close that follows says nothing', async () => {
			const { server, sockets, connection, advance, enter } = await setUp();
			enter();
			sockets.last().receive({ t: 'err', code: 'kicked' });
			sockets.last().close(1006);
			expect(connection.state).toEqual({
				phase: 'out',
				exit: { why: 'closed', reason: 'kicked', code: 1006 },
			});
			await advance(60_000);
			expect(server.callsTo(TICKET)).toBe(1);
		});

		it('goes on to the room a public room moved the player to, at once, and never back', async () => {
			const { server, sockets, connection, advance, enter } = await setUp();
			enter();
			const socket = sockets.last();
			const room = { roomId: 'b'.repeat(64), code: 'BCDF' };
			socket.receive({ t: 'moved', room });
			expect(connection.state).toEqual({ phase: 'out', exit: { why: 'moved', room } });
			expect(socket.closedWith).toBeNull();
			// The server's own close, right after, changes nothing.
			socket.close(4014, 'moved');
			expect(connection.state).toEqual({ phase: 'out', exit: { why: 'moved', room } });
			await advance(60_000);
			expect(server.callsTo(TICKET)).toBe(1);
		});

		it('opens the room again on retry once the stay is over', async () => {
			const { server, sockets, connection, enter } = await setUp();
			enter();
			sockets.last().close(4009, 'replaced');
			connection.retry();
			expect(connection.state).toEqual({ phase: 'connecting' });
			await settle();
			expect(server.callsTo(TICKET)).toBe(2);
			enter();
			expect(connection.state.phase).toBe('in');
		});
	});

	describe('a room that may be gone', () => {
		/** Fails `count` tries in a row, each socket dropping before its welcome. */
		async function failTries(
			{ sockets, advance }: Awaited<ReturnType<typeof setUp>>,
			count: number,
		) {
			sockets.last().close(1006);
			for (let failed = 1; failed < count; failed += 1) {
				await advance(maxMs);
				sockets.last().close(1006);
			}
		}

		it('asks whether the code still finds the room after several failed tries', async () => {
			const setup = await setUp();
			await failTries(setup, RESOLVE_AFTER_FAILURES);
			expect(setup.server.callsTo(BY_CODE)).toBe(0);
			await setup.advance(maxMs);
			expect(setup.server.calls.slice(-2)).toEqual([BY_CODE, TICKET]);
			setup.enter();
			expect(setup.connection.state.phase).toBe('in');
		});

		it('ends as gone when the code finds no room', async () => {
			const setup = await setUp();
			setup.server.answer(BY_CODE, { status: 404, body: { error: 'room_not_found' } });
			await failTries(setup, RESOLVE_AFTER_FAILURES);
			await setup.advance(maxMs);
			expect(setup.connection.state).toEqual({ phase: 'out', exit: { why: 'gone' } });
			expect(setup.server.callsTo(TICKET)).toBe(RESOLVE_AFTER_FAILURES);
		});

		it('ends as gone when the code finds another room', async () => {
			const setup = await setUp();
			setup.server.answer(BY_CODE, { status: 200, body: { roomId: 'room-other', code: CODE } });
			await failTries(setup, RESOLVE_AFTER_FAILURES);
			await setup.advance(maxMs);
			expect(setup.connection.state).toEqual({ phase: 'out', exit: { why: 'gone' } });
		});

		it("goes on when the code can't be asked", async () => {
			const setup = await setUp();
			setup.server.answer(BY_CODE, () => {
				throw new TypeError('Failed to fetch');
			});
			await failTries(setup, RESOLVE_AFTER_FAILURES);
			await setup.advance(maxMs);
			expect(setup.server.calls.slice(-2)).toEqual([BY_CODE, TICKET]);
		});
	});

	describe('a ticket that fails', () => {
		it('ends the stay with a wait after too many tickets, and nothing tries again by itself', async () => {
			const setup = await setUpWithTicket({ status: 429, body: { error: 'too_many_tickets' } });
			expect(setup.connection.state).toEqual({
				phase: 'out',
				exit: { why: 'failed', failure: { kind: 'note', text: 'failure.wait', retry: false } },
			});
			await setup.advance(60_000);
			expect(setup.server.callsTo(TICKET)).toBe(1);
		});

		it('ends the stay as banned, saying until when and why, and nothing asks again', async () => {
			const until = Date.UTC(2026, 11, 21, 17, 31);
			const setup = await setUpWithTicket({
				status: 403,
				body: { error: 'banned', until, reason: 'drawing' },
			});
			expect(setup.connection.state).toEqual({
				phase: 'out',
				exit: { why: 'banned', ban: { until, reason: 'drawing' } },
			});
			await setup.advance(60_000);
			expect(setup.server.callsTo(TICKET)).toBe(1);
		});

		it('ends a stay as banned where its reconnection’s ticket is refused', async () => {
			const { server, sockets, advance, enter, connection } = await setUp();
			enter();
			server.answer(TICKET, {
				status: 403,
				body: { error: 'banned', until: null, reason: 'other' },
			});
			sockets.last().close(1006);
			await advance(maxMs);
			expect(connection.state).toEqual({
				phase: 'out',
				exit: { why: 'banned', ban: { until: null, reason: 'other' } },
			});
			await advance(maxMs * 4);
			expect(server.callsTo(TICKET)).toBe(2);
		});

		it('ends the stay for the maintenance screen', async () => {
			const { connection } = await setUpWithTicket({ status: 503, body: { error: 'maintenance' } });
			expect(connection.state).toEqual({
				phase: 'out',
				exit: { why: 'failed', failure: { kind: 'maintenance' } },
			});
		});

		it("ends the stay for an answer another try won't change", async () => {
			const { connection } = await setUpWithTicket({ status: 400, body: { error: 'bad_room' } });
			expect(connection.state).toEqual({
				phase: 'out',
				exit: { why: 'failed', failure: { kind: 'note', text: 'failure.unexpected', retry: true } },
			});
		});

		it('tries again after no connection, or a server error', async () => {
			for (const answer of [
				() => {
					throw new TypeError('Failed to fetch');
				},
				{ status: 500, body: { error: 'internal' } },
				{ status: 502, body: '<html>' },
			]) {
				const { server, connection, advance } = await setUpWithTicket(answer);
				expect(connection.state).toEqual({ phase: 'connecting' });
				await advance(firstMs * 2);
				expect(server.callsTo(TICKET)).toBe(2);
			}
		});

		it('ends the stay as signed out without a session', async () => {
			const { server, connection } = await setUp({ hoursLeft: null });
			expect(connection.state).toEqual({ phase: 'out', exit: { why: 'signed_out' } });
			expect(server.calls).toEqual([]);
		});

		it('ends the stay as signed out when the session turns out to be dead', async () => {
			const { connection } = await setUpWithTicket({
				status: 401,
				body: { error: 'session_revoked' },
			});
			expect(connection.state).toEqual({ phase: 'out', exit: { why: 'signed_out' } });
		});

		/** A connection whose first ticket gets `answer`. */
		function setUpWithTicket(answer: Answer | (() => Answer)) {
			const server = fakeServer();
			server.answer(TICKET, answer);
			return setUp({ server });
		}
	});

	describe('streamer mode', () => {
		const live = (ticket: string, audience = false) =>
			roomSocketPath(ROOM_ID, ticket, 'discord-mobile', { live: true, audience });

		it('says so on every socket while the mode is on, as each try finds it', async () => {
			let on = true;
			const { sockets, advance, enter } = await setUp({ live: () => on });
			expect(sockets.last().path).toBe(live('tkt-1'));
			// A try that fails before its welcome says it again.
			sockets.last().close(1006);
			await advance(firstMs * 2);
			expect(sockets.last().path).toBe(live('tkt-2'));
			enter();
			// Turned off meanwhile, the next socket no longer says it, and on again, it does.
			on = false;
			sockets.last().close(1006);
			await advance(firstMs);
			expect(sockets.last().path).toBe(roomSocketPath(ROOM_ID, 'tkt-3', 'discord-mobile'));
			on = true;
			enter();
			sockets.last().close(4000, 'silent');
			await advance(firstMs);
			expect(sockets.last().path).toBe(live('tkt-4'));
		});

		it('says it along with going back to the audience', async () => {
			const { sockets } = await setUp({ live: () => true, audience: true });
			expect(sockets.last().path).toBe(live('tkt-1', true));
		});

		it('says nothing of it while the mode is off, or without one', async () => {
			const off = await setUp({ live: () => false });
			expect(off.sockets.last().path).toBe(roomSocketPath(ROOM_ID, 'tkt-1', 'discord-mobile'));
			const none = await setUp();
			expect(none.sockets.last().path).toBe(roomSocketPath(ROOM_ID, 'tkt-1', 'discord-mobile'));
		});
	});

	describe('the link’s source', () => {
		const from = (ticket: string, audience = false) =>
			roomSocketPath(ROOM_ID, ticket, 'discord-mobile', { from: 'streamer', audience });

		it('says it on every socket, reconnections included', async () => {
			const { sockets, advance, enter } = await setUp({ from: 'streamer' });
			expect(sockets.last().path).toBe(from('tkt-1'));
			expect(new URL(sockets.last().path, 'wss://x').searchParams.get('from')).toBe('streamer');
			sockets.last().close(1006);
			await advance(firstMs * 2);
			expect(sockets.last().path).toBe(from('tkt-2'));
			enter(welcome(5, { audience: { points: 40 } }));
			sockets.last().close(4000, 'silent');
			await advance(firstMs);
			expect(sockets.last().path).toBe(from('tkt-3', true));
		});

		it('says nothing of it without one', async () => {
			const { sockets } = await setUp();
			expect(sockets.last().path).toBe(roomSocketPath(ROOM_ID, 'tkt-1', 'discord-mobile'));
			expect(sockets.last().path).not.toContain('from');
		});
	});

	describe('the audience', () => {
		const AUDIENCE = { audience: { points: 40 } } as const;
		const member = roomSocketPath(ROOM_ID, 'tkt-2', 'discord-mobile');
		const back = (ticket: string) =>
			roomSocketPath(ROOM_ID, ticket, 'discord-mobile', { audience: true });

		it('goes back to the audience on each reconnection once a welcome put the player in it', async () => {
			const { sockets, connection, advance, enter } = await setUp();
			enter(welcome(5, AUDIENCE));
			expect(connection.state).toMatchObject({ phase: 'in', room: { audience: { points: 40 } } });
			sockets.last().close(1006);
			await advance(firstMs);
			expect(sockets.last().path).toBe(back('tkt-2'));
			// A try that fails before its welcome still goes back to it.
			sockets.last().close(1006);
			await advance(firstMs * 2);
			expect(sockets.last().path).toBe(back('tkt-3'));
			enter(welcome(6, AUDIENCE));
			sockets.last().close(4000, 'silent');
			await advance(firstMs);
			expect(sockets.last().path).toBe(back('tkt-4'));
		});

		it('never asks for the audience after a member’s welcome', async () => {
			const { sockets, advance, enter } = await setUp();
			enter();
			sockets.last().close(1006);
			await advance(firstMs);
			expect(sockets.last().path).toBe(member);
		});

		it('goes back to the audience after moving to it, and to a seat after taking one', async () => {
			for (const seat of [takeSeat(), acceptInvite()]) {
				const { sockets, connection, advance, enter } = await setUp();
				enter();
				const moved = follow(connection.act(moveToAudience()));
				const [toAudience] = acts(sockets.last());
				expect(toAudience).toMatchObject({ type: 'room.to_audience' });
				expect(toAudience).not.toHaveProperty('payload');
				sockets.last().receive({ ...state(6), cid: toAudience?.cid, by: LUNA });
				sockets.last().receive(welcome(6, AUDIENCE));
				await settle();
				expect(moved.outcome).toMatchObject({ ok: true });
				sockets.last().close(1006);
				await advance(firstMs);
				expect(sockets.last().path).toBe(back('tkt-2'));

				enter(welcome(6, AUDIENCE));
				const seated = follow(connection.act(seat));
				const [taken] = acts(sockets.last());
				expect(taken).toMatchObject({ type: seat.type });
				sockets.last().receive({ ...state(7), cid: taken?.cid, by: LUNA });
				sockets.last().receive(welcome(7));
				await settle();
				expect(seated.outcome).toMatchObject({ ok: true });
				expect(connection.state.phase === 'in' && connection.state.room.audience).toBeUndefined();
				sockets.last().close(1006);
				await advance(firstMs);
				expect(sockets.last().path).toBe(roomSocketPath(ROOM_ID, 'tkt-3', 'discord-mobile'));
			}
		});

		it('goes back to a live room’s audience, through its door by itself after a yes', async () => {
			const { sockets, connection, states, advance } = await setUp();
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			connection.join();
			sockets.last().receive(welcome(5, AUDIENCE));
			sockets.last().close(1006);
			await advance(firstMs);
			expect(sockets.last().path).toBe(back('tkt-2'));
			const shown = states.length;
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			expect(sent(sockets.last())).toEqual([{ t: 'join' }]);
			expect(states.slice(shown)).toEqual([]);
			sockets.last().receive(welcome(9, AUDIENCE));
			expect(connection.state).toMatchObject({
				phase: 'in',
				room: { seq: 9, audience: { points: 40 } },
			});
			sockets.last().close(1006);
			await advance(firstMs);
			expect(sockets.last().path).toBe(back('tkt-3'));
		});

		it('goes back to the audience when the player takes the room back with Play here', async () => {
			const { sockets, connection, enter } = await setUp();
			enter(welcome(5, AUDIENCE));
			sockets.last().close(4009, 'replaced');
			connection.retry();
			await settle();
			expect(sockets.last().path).toBe(back('tkt-2'));
		});

		it('updates the audience with each crowd, keeping the rest of the room', async () => {
			const { sockets, connection, enter } = await setUp();
			enter(welcome(5, AUDIENCE));
			const hands = [{ id: SOL, name: 'Sol', avatar: null }];
			sockets.last().receive({ t: 'crowd', count: 3, hands, seats: 1, hostPicks: true });
			expect(connection.state).toEqual({
				phase: 'in',
				room: {
					...snapshotOf(welcome(5, AUDIENCE)),
					view: view(5, {
						audience: { ...view(5).audience, count: 3, hands, seats: 1, hostPicks: true },
					}),
				},
			});
			sockets.last().receive({ t: 'audience_me', points: 55 });
			expect(connection.state).toMatchObject({ room: { audience: { points: 55 } } });
		});

		it('leaves as a member does: tells the room, closes normally, and the room’s ack and close change nothing', async () => {
			const { server, sockets, connection, advance, enter } = await setUp();
			enter(welcome(5, AUDIENCE));
			connection.leave();
			expect(framesOf(sockets.last())).toEqual(['{"t":"act","type":"room.leave"}']);
			expect(sockets.last().closedWith).toBe(1000);
			expect(connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
			sockets.last().receive({ t: 'ack', cid: 'k3j9x0aa' });
			sockets.last().close(1000, 'left');
			expect(connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
			await advance(60_000);
			expect(server.callsTo(TICKET)).toBe(1);
			// Opened again, the room isn't one the player comes back to the audience of.
			connection.retry();
			await settle();
			expect(sockets.last().path).toBe(member);
		});

		it('goes back to the audience from the first try when the page last had the player in it, until a member’s welcome', async () => {
			const { sockets, advance, enter } = await setUp({ audience: true });
			expect(sockets.last().path).toBe(back('tkt-1'));
			// A try that fails before its welcome still goes back to it.
			sockets.last().close(1006);
			await advance(firstMs * 2);
			expect(sockets.last().path).toBe(back('tkt-2'));
			// The room seated the player meanwhile, as an invitation they accepted elsewhere does.
			enter();
			sockets.last().close(1006);
			await advance(firstMs);
			expect(sockets.last().path).toBe(roomSocketPath(ROOM_ID, 'tkt-3', 'discord-mobile'));
		});

		it('opens as a member when the page didn’t have the player in the audience', async () => {
			const { sockets } = await setUp({ audience: false });
			expect(sockets.last().path).toBe(roomSocketPath(ROOM_ID, 'tkt-1', 'discord-mobile'));
		});

		it('ignores an audience_me to a member, telling nothing', async () => {
			const { sockets, connection, states, enter } = await setUp();
			enter();
			const before = connection.state;
			const told = states.length;
			sockets.last().receive({ t: 'audience_me', points: 55 });
			expect(connection.state).toBe(before);
			expect(states).toHaveLength(told);
			expect(connection.state.phase === 'in' && connection.state.room.audience).toBeUndefined();
		});

		it('ends the stay as left on a normal close the player didn’t ask for here, as their own leave does', async () => {
			for (const reason of ['left', '']) {
				const { server, sockets, connection, advance } = await setUp();
				sockets.last().open();
				sockets.last().receive({ t: 'live', streamers: ['Sol'] });
				connection.join();
				sockets.last().receive(welcome(5, AUDIENCE));
				// The player left from another of their sockets, which the room closes this one after.
				sockets.last().close(NORMAL_CLOSE, reason);
				expect(connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
				await advance(60_000);
				expect(server.callsTo(TICKET)).toBe(1);
				// Opened again, neither the audience nor the yes at the door is the player's any more.
				connection.retry();
				await settle();
				expect(sockets.last().path).toBe(member);
				sockets.last().open();
				sockets.last().receive({ t: 'live', streamers: ['Sol'] });
				expect(connection.state).toEqual({ phase: 'door', streamers: ['Sol'] });
			}
		});
	});

	describe('leaving', () => {
		it('tells the room, and closes the socket normally', async () => {
			const { server, sockets, connection, advance, enter } = await setUp();
			enter();
			connection.leave();
			expect(framesOf(sockets.last())).toEqual(['{"t":"act","type":"room.leave"}']);
			expect(sockets.last().closedWith).toBe(1000);
			expect(connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
			sockets.last().close(1000, 'left');
			expect(connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
			await advance(60_000);
			expect(server.callsTo(TICKET)).toBe(1);
		});

		it('stops trying when the player leaves while the room opens again', async () => {
			const { server, sockets, connection, advance, enter } = await setUp();
			enter();
			sockets.last().close(1006);
			connection.leave();
			await advance(60_000);
			expect(server.callsTo(TICKET)).toBe(1);
			expect(connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
		});

		it('stops trying when the player leaves as soon as they hear it opens again', async () => {
			const { server, sockets, connection, advance, enter } = await setUp();
			enter();
			connection.subscribe((value) => {
				if (value.phase === 'reconnecting') connection.leave();
			});
			sockets.last().close(1006);
			await advance(60_000);
			expect(server.callsTo(TICKET)).toBe(1);
			expect(connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
		});

		it('stops trying when the player leaves as soon as they hear a retry starts', async () => {
			const { server, sockets, connection, advance, enter } = await setUp();
			enter();
			sockets.last().close(4009, 'replaced');
			connection.subscribe((value) => {
				if (value.phase === 'connecting') connection.leave();
			});
			connection.retry();
			await advance(60_000);
			expect(server.callsTo(TICKET)).toBe(1);
			expect(connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
		});
	});

	describe('actions', () => {
		it('sends each action with an id of its own, and the step it acted on when given', async () => {
			const { sockets, connection, enter } = await setUp();
			enter();
			void connection.act(renameInRoom('Lu'));
			void connection.act(transferHost(SOL), { atStep: 3 });
			const [rename, transfer] = acts(sockets.last());
			expect(rename).toEqual({
				t: 'act',
				cid: expect.any(String),
				type: 'room.rename',
				payload: { name: 'Lu' },
			});
			expect(transfer).toEqual({
				t: 'act',
				cid: expect.any(String),
				at_step: 3,
				type: 'room.transfer_host',
				payload: { to: SOL },
			});
			expect(rename?.cid?.length).toBeGreaterThanOrEqual(ACTION_ID_MIN_LENGTH);
			expect(rename?.cid).not.toBe(transfer?.cid);
		});

		it('settles on the first answer with its id: an err, a state, an fx or an ack', async () => {
			const { sockets, connection, enter } = await setUp();
			enter();
			const refused = follow(connection.act(renameInRoom('Lu')));
			const changed = follow(connection.act(transferHost(SOL)));
			const shown = follow(connection.act({ type: 'game.mark', errors: [] }));
			const acked = follow(connection.act(reportPlayer(SOL, 'name')));
			const [a, b, c, d] = acts(sockets.last()).map((act) => act.cid);
			// Answers to others' actions, or to none, settle nothing.
			sockets.last().receive({ t: 'ack', cid: 'another-1' });
			sockets.last().receive({ t: 'fx', cid: null, by: null, events: [] });
			sockets.last().receive({ ...state(6), cid: 'another-2', by: SOL });
			await settle();
			expect([refused, changed, shown, acked].map((action) => action.outcome)).toEqual([
				undefined,
				undefined,
				undefined,
				undefined,
			]);

			const transferred = { ...state(7, { hostId: SOL }), cid: b, by: LUNA };
			const marked = { t: 'fx', cid: c, by: LUNA, events: [{ type: 'mark' }] };
			sockets.last().receive({ t: 'err', cid: a, code: 'blocked_word' });
			sockets.last().receive(transferred);
			sockets.last().receive(marked);
			sockets.last().receive({ t: 'ack', cid: d });
			await settle();
			expect(refused.outcome).toEqual({ ok: false, why: 'refused', code: 'blocked_word' });
			expect(changed.outcome).toEqual({ ok: true, answer: transferred });
			expect(shown.outcome).toEqual({ ok: true, answer: marked });
			expect(acked.outcome).toEqual({ ok: true, answer: { t: 'ack', cid: d } });
		});

		it('settles a blob asked for on the blob with its id, which changes nothing of the room', async () => {
			const { sockets, connection, enter } = await setUp();
			enter();
			const room = connection.state;
			const read = follow(connection.act(readBlob('0:1')));
			const [cid] = acts(sockets.last()).map((act) => act.cid);
			expect(acts(sockets.last())[0]).toMatchObject({ type: 'room.blob', payload: { id: '0:1' } });
			// Another socket's answer, or one with no id, settles nothing.
			sockets.last().receive({ t: 'blob', cid: 'another-1', id: '0:1', value: 'AQA=' });
			sockets.last().receive({ t: 'blob', id: '0:1', value: 'AQA=' });
			await settle();
			expect(read.outcome).toBeUndefined();
			const blob = { t: 'blob', cid, id: '0:1', value: 'AQA=' };
			sockets.last().receive(blob);
			await settle();
			expect(read.outcome).toEqual({ ok: true, answer: blob });
			expect(connection.state).toBe(room);
		});

		it('settles once, on the err, when a state with the same id follows it', async () => {
			const { sockets, connection, enter } = await setUp();
			enter();
			const outcome = connection.act({ type: 'game.vote', errors: [] }, { atStep: 0 });
			const [cid] = acts(sockets.last()).map((act) => act.cid);
			sockets.last().receive({ t: 'err', cid, code: 'too_late' });
			// The same message closed an overdue phase.
			sockets.last().receive({ ...state(6, { step: 1 }), cid, by: LUNA });
			expect(await outcome).toEqual({ ok: false, why: 'refused', code: 'too_late' });
			expect(connection.state).toMatchObject({ phase: 'in', room: { seq: 6 } });
		});

		it('settles once the room has its answer, even when the player leaves on hearing it', async () => {
			const kept = await setUp();
			kept.enter();
			const seq = kept.connection
				.act(transferHost(SOL))
				.then(() => (kept.connection.state.phase === 'in' ? kept.connection.state.room.seq : 0));
			const [cid] = acts(kept.sockets.last()).map((act) => act.cid);
			kept.sockets.last().receive({ ...state(6, { hostId: SOL }), cid, by: LUNA });
			expect(await seq).toBe(6);

			const left = await setUp();
			left.enter();
			const outcome = left.connection.act(transferHost(SOL));
			const [leftCid] = acts(left.sockets.last()).map((act) => act.cid);
			left.connection.subscribe((value) => {
				if (value.phase === 'in' && value.room.seq === 6) left.connection.leave();
			});
			left.sockets.last().receive({ ...state(6, { hostId: SOL }), cid: leftCid, by: LUNA });
			expect(await outcome).toMatchObject({ ok: true });
			expect(left.connection.state).toEqual({ phase: 'out', exit: { why: 'left' } });
		});

		it("fails as timed out with no answer in time, and checks the socket with the heartbeat's own answer", async () => {
			const unanswered = await setUp();
			unanswered.enter();
			const outcome = follow(unanswered.connection.act(renameInRoom('Lu')));
			await unanswered.advance(ACTION_TIMEOUT_MS - 1);
			expect(outcome.outcome).toBeUndefined();
			expect(sent(unanswered.sockets.last())).not.toContainEqual({ t: 'hb' });
			await unanswered.advance(1);
			expect(outcome.outcome).toEqual({ ok: false, why: 'timed_out', retry: expect.any(Function) });
			expect(sent(unanswered.sockets.last()).at(-1)).toEqual({ t: 'hb' });
			// Others' news keeps coming, but no answer to the heartbeat itself.
			unanswered.sockets.last().receive(state(6));
			await unanswered.advance(HEARTBEAT_ANSWER_MS);
			expect(unanswered.connection.state.phase).toBe('reconnecting');

			const answered = await setUp();
			answered.enter();
			void answered.connection.act(renameInRoom('Lu'));
			await answered.advance(ACTION_TIMEOUT_MS);
			answered.sockets.last().receive({ t: 'hb_ack' });
			await answered.advance(HEARTBEAT_ANSWER_MS);
			expect(answered.connection.state.phase).toBe('in');
			expect(answered.sockets.opened).toHaveLength(1);
		});

		it('ignores an answer that comes after the action timed out', async () => {
			const { sockets, connection, advance, enter } = await setUp();
			enter();
			const outcome = follow(connection.act(renameInRoom('Lu')));
			const [cid] = acts(sockets.last()).map((act) => act.cid);
			await advance(ACTION_TIMEOUT_MS);
			sockets.last().receive({ t: 'err', cid, code: 'blocked_word' });
			await settle();
			expect(outcome.outcome).toMatchObject({ ok: false, why: 'timed_out' });
		});

		it('fails at once when the socket drops, and a retry goes again with the same id once back in', async () => {
			const { sockets, connection, advance, enter } = await setUp();
			enter();
			const first = connection.act(transferHost(SOL), { atStep: 4 });
			const [act] = acts(sockets.last());
			sockets.last().close(1006);
			const outcome = await first;
			expect(outcome).toEqual({ ok: false, why: 'offline', retry: expect.any(Function) });
			await advance(firstMs);
			enter(welcome(7));
			const again = retryOf(outcome)();
			expect(acts(sockets.last())).toEqual([act]);
			sockets.last().receive({ t: 'ack', cid: act?.cid });
			expect(await again).toEqual({ ok: true, answer: { t: 'ack', cid: act?.cid } });
		});

		it('fails as offline outside the room without sending, and a retry while one waits shares it', async () => {
			const { sockets, connection } = await setUp();
			const outcome = await connection.act(renameInRoom('Lu'));
			expect(outcome).toEqual({ ok: false, why: 'offline', retry: expect.any(Function) });
			sockets.last().open();
			sockets.last().receive({ t: 'live', streamers: ['Sol'] });
			expect(await retryOf(outcome)()).toMatchObject({ ok: false, why: 'offline' });
			expect(sent(sockets.last())).toEqual([]);
			sockets.last().receive(welcome());
			const again = retryOf(outcome)();
			const twice = retryOf(outcome)();
			const sentActs = acts(sockets.last());
			expect(sentActs).toHaveLength(1);
			sockets.last().receive({ t: 'ack', cid: sentActs[0]?.cid });
			expect(await twice).toEqual(await again);
			expect(await again).toMatchObject({ ok: true });
		});

		it('fails every action still waiting when the player leaves', async () => {
			const { connection, enter } = await setUp();
			enter();
			const outcome = connection.act(renameInRoom('Lu'));
			connection.leave();
			expect(await outcome).toMatchObject({ ok: false, why: 'offline' });
		});
	});

	describe("the server's clock", () => {
		const SERVER = 1_793_551_000_000;

		it("has no time before the first welcome, then the welcome's own until the pings answer", async () => {
			const { clock, connection, enter } = await setUp();
			expect(connection.clock.now()).toBeNull();
			clock.advance(1_000);
			enter(welcome(5, { serverTime: SERVER }));
			expect(connection.clock.now()).toBe(SERVER);
			clock.advance(250);
			expect(connection.clock.now()).toBe(SERVER + 250);
		});

		it('pings after the welcome, one at a time, and takes the median of their estimates', async () => {
			const { clock, sockets, connection, enter } = await setUp();
			// The server's clock is this far ahead of the device's.
			const ahead = SERVER;
			enter(welcome(5, { serverTime: SERVER }));
			// Each round trip's estimate is off by this much, one by a lot, as when its way back was slow.
			const errors = [40, -20, 900, 0, 10];
			expect(errors).toHaveLength(CLOCK_PINGS);
			for (const [index, error] of errors.entries()) {
				expect(pings(sockets.last())).toHaveLength(index + 1);
				const ping = pings(sockets.last()).at(-1);
				const sentAt = clock.now();
				clock.advance(200 + index * 30);
				// A pong for no ping of this socket's changes nothing.
				sockets.last().receive({ t: 'pong', cid: 'not-a-ping', now: 0 });
				const halfway = (sentAt + clock.now()) / 2;
				sockets.last().receive({ t: 'pong', cid: ping?.cid, now: halfway + ahead + error });
			}
			expect(pings(sockets.last())).toHaveLength(CLOCK_PINGS);
			expect(connection.clock.now()).toBe(clock.now() + ahead + 10);
			const cids = pings(sockets.last()).map((ping) => ping.cid);
			expect(new Set(cids).size).toBe(CLOCK_PINGS);
			for (const cid of cids) expect(cid.length).toBeGreaterThanOrEqual(ACTION_ID_MIN_LENGTH);
		});

		it('starts over after each welcome, and keeps its estimate while the room opens again', async () => {
			const { clock, sockets, connection, advance, enter } = await setUp();
			enter(welcome(5, { serverTime: SERVER }));
			const [ping] = pings(sockets.last());
			clock.advance(100);
			sockets.last().receive({ t: 'pong', cid: ping?.cid, now: SERVER + 50 + 30 });
			expect(connection.clock.now()).toBe(SERVER + 100 + 30);

			sockets.last().receive(welcome(9, { serverTime: SERVER + 5_000 }));
			expect(connection.clock.now()).toBe(SERVER + 5_000);
			expect(pings(sockets.last())).toHaveLength(3);
			// The answer to the ping before that welcome comes too late to count.
			sockets.last().receive({ t: 'pong', cid: pings(sockets.last())[1]?.cid, now: 0 });
			expect(connection.clock.now()).toBe(SERVER + 5_000);

			sockets.last().close(1006);
			expect(connection.clock.now()).toBe(SERVER + 5_000);
			await advance(firstMs);
			expect(connection.clock.now()).toBe(SERVER + 5_000 + firstMs);
		});
	});

	describe('the overdue nudge', () => {
		const SERVER = 1_793_551_000_000;
		const { afterMs, jitterMs } = OVERDUE_NUDGE;

		const game = (deadline: number | null): GameState => ({
			id: 'impostor',
			phase: 'vote',
			deadline,
			view: {},
		});

		/** In a room whose phase at `step` closes `inMs` after the welcome, on the server's clock. */
		async function inPhase(step: number, inMs: number, random = () => 0.5) {
			const setup = await setUp({ random });
			setup.enter(
				welcome(5, { serverTime: SERVER, view: view(5, { step, game: game(SERVER + inMs) }) }),
			);
			/** The nudges the socket sent. */
			const nudges = () => acts(setup.sockets.last()).filter((act) => act.type === 'room.advance');
			/** Answers each nudge as a room whose own clock says the phase isn't due would. */
			const refuse = () => {
				for (const nudge of nudges()) {
					setup.sockets.last().receive({ t: 'err', cid: nudge.cid, code: 'not_due' });
				}
			};
			return { ...setup, nudges, refuse };
		}

		/**
		 * Answers each of the clock's pings after a round trip of `tripMs`, as a server whose clock is
		 * `shift` past what the welcome's time said it was.
		 */
		function answerPings(setup: Awaited<ReturnType<typeof inPhase>>, shift: number, tripMs = 100) {
			const { clock, sockets } = setup;
			const offset = SERVER - clock.now() + shift;
			for (let count = 0; count < CLOCK_PINGS; count += 1) {
				const ping = pings(sockets.last()).at(-1);
				const sentAt = clock.now();
				clock.advance(tripMs);
				sockets
					.last()
					.receive({ t: 'pong', cid: ping?.cid, now: offset + (sentAt + clock.now()) / 2 });
			}
		}

		it('sends room.advance once the deadline is past by the margin, and again with a random spread while the phase stays', async () => {
			const { clock, sockets, nudges, refuse } = await inPhase(3, 1_000);
			clock.advance(1_000 + afterMs + jitterMs / 2 - 1);
			expect(nudges()).toEqual([]);
			clock.advance(1);
			expect(nudges()).toEqual([{ t: 'act', cid: expect.any(String), type: 'room.advance' }]);
			refuse();
			// A change that leaves the phase as it was doesn't stop it.
			sockets.last().receive(state(6, { step: 3, game: game(SERVER + 1_000), hostId: SOL }));
			clock.advance(afterMs + jitterMs / 2 - 1);
			expect(nudges()).toHaveLength(1);
			clock.advance(1);
			expect(nudges()).toHaveLength(2);
			refuse();
			clock.advance(afterMs + jitterMs / 2);
			expect(nudges()).toHaveLength(3);
			expect(new Set(nudges().map((nudge) => nudge.cid)).size).toBe(3);
		});

		it('spreads each wait by a random part', async () => {
			const { clock, nudges } = await inPhase(3, 1_000, () => 0.9);
			clock.advance(1_000 + afterMs + jitterMs * 0.9 - 1);
			expect(nudges()).toHaveLength(0);
			clock.advance(1);
			expect(nudges()).toHaveLength(1);
		});

		it('stops when a new state moves the phase on, and follows the next deadline', async () => {
			const { clock, sockets, nudges, refuse } = await inPhase(3, 1_000);
			clock.advance(1_000 + afterMs + jitterMs / 2);
			expect(nudges()).toHaveLength(1);
			refuse();
			sockets.last().receive(state(6, { step: 4, game: game(SERVER + 9_000) }));
			clock.advance(9_000 + afterMs + jitterMs / 2 - clock.now() - 1);
			expect(nudges()).toHaveLength(1);
			clock.advance(1);
			expect(nudges()).toHaveLength(2);
			refuse();
			sockets.last().receive(state(7, { step: 5, game: null }));
			clock.advance(10_000);
			expect(nudges()).toHaveLength(2);
		});

		it('waits for the deadline past the margin on the clock as the pings correct it, later or earlier', async () => {
			// The pings find the server's clock later than the welcome said, as when it was slow to come,
			// or earlier.
			for (const shift of [400, -300]) {
				const phase = await inPhase(3, 1_000);
				const { clock, nudges } = phase;
				const due = clock.now() + 1_000 + afterMs + jitterMs / 2 - shift;
				answerPings(phase, shift);
				clock.advance(due - clock.now() - 1);
				expect(nudges()).toEqual([]);
				clock.advance(1);
				expect(nudges()).toHaveLength(1);
			}
		});

		it('keeps a nudge that already went on its schedule as the pings correct the clock', async () => {
			const phase = await inPhase(3, -60_000);
			const { clock, nudges, refuse } = phase;
			clock.advance(0);
			expect(nudges()).toHaveLength(1);
			refuse();
			const next = clock.now() + afterMs + jitterMs / 2;
			answerPings(phase, 400);
			clock.advance(next - clock.now() - 1);
			expect(nudges()).toHaveLength(1);
			clock.advance(1);
			expect(nudges()).toHaveLength(2);
		});

		it('nudges at once in a room it comes into overdue, and never in a phase with no deadline', async () => {
			const overdue = await inPhase(3, -60_000);
			overdue.clock.advance(0);
			expect(overdue.nudges()).toHaveLength(1);

			const open = await setUp();
			open.enter(welcome(5, { serverTime: SERVER, view: view(5, { step: 3, game: game(null) }) }));
			open.clock.advance(20_000);
			expect(acts(open.sockets.last())).toEqual([]);
		});
	});

	describe('privacy', () => {
		afterEach(() => {
			vi.restoreAllMocks();
		});

		it('logs nothing, and no error it meets or state it tells names the room, the ticket or the player', async () => {
			const logs = (['debug', 'info', 'log', 'warn', 'error'] as const).map((method) =>
				vi.spyOn(console, method),
			);
			const server = fakeServer();
			server.answer(TICKET, { status: 500, body: { error: 'internal' } });
			server.answer(BY_CODE, { status: 429, body: { error: 'too_many_attempts' } });
			const errors: unknown[] = [];
			let refused = false;
			const sockets = fakeSockets();
			const { connection, advance } = await setUp({
				server,
				onError: (error) => errors.push(error),
				openSocket: (path, events) => {
					if (!refused) {
						refused = true;
						const error = new Error(`The address ${path} is invalid`);
						errors.push(error);
						throw error;
					}
					return sockets.openSocket(path, events);
				},
			});
			// A failed ticket, a refused socket, a socket that drops: the code is asked again.
			await advance(maxMs);
			await advance(maxMs);
			sockets.last().close(1006);
			await advance(maxMs);
			sockets.last().open();
			sockets.last().receive(`{"t":"welcome","you":"${LUNA}","name":"Luna"}`);
			sockets.last().close(4010, 'kicked');

			for (const log of logs) expect(log).not.toHaveBeenCalled();
			const secrets = [ROOM_ID, CODE, 'tkt-', LUNA, 'Luna'];
			const told = JSON.stringify(connection.state);
			const messages = errors
				.filter((error) => !(error instanceof Error && error.message.startsWith('The address')))
				.map((error) => (error instanceof Error ? `${error.name}: ${error.message}` : ''));
			expect(messages.length).toBeGreaterThan(0);
			for (const secret of secrets) {
				expect(told).not.toContain(secret);
				for (const message of messages) expect(message).not.toContain(secret);
			}
		});
	});
});
