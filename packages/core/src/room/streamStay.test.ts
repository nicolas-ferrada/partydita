import {
	CLOSE_CODES,
	HEARTBEAT_ANSWER_MS,
	HEARTBEAT_INTERVAL_MS,
	obsSocketPath,
	OPENING_STEP_MS,
	OVERDUE_NUDGE,
	RECONNECT_BACKOFF,
	type RoomView,
	type ServerMessage,
	type Welcome,
} from '@partydita/protocol';
import { OBS_ASK_SHOWING_MS, OBS_ASK_WAITING_MS } from '@partydita/protocol/obsTicket';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiClient, type ApiClient, type Fetch, type HttpRequest } from '../api/client';
import type { Timers } from '../timers';
import type { OpenSocket } from './socket';
import { createStreamStay, type StreamStayState } from './streamStay';

const KEY = 'stream-screen-test-key';
const OWNER = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const ROOM_ID = 'a3f9'.repeat(16);
const OTHER_ID = 'b7c1'.repeat(16);
const ASK = '/api/obs/ticket';
const { firstMs, maxMs } = RECONNECT_BACKOFF;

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
		/** Moves the time on, running each timer as its time comes. */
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
	};
}

interface Answer {
	readonly status: number;
	readonly body?: unknown;
}

/**
 * The server's side of the asks: it answers as the API does for where the owner is now, unless an
 * answer is queued. A queued answer that throws stands for no connection.
 */
function fakeServer() {
	const asks: { readonly path: string; readonly request: HttpRequest }[] = [];
	const queue: (() => Answer | Promise<Answer>)[] = [];
	let tickets = 0;
	const server = {
		/** The room the owner is in now, or null for none. */
		where: ROOM_ID as string | null,
		asks,
		/** What each ask sent. */
		bodies: () => asks.map((ask) => JSON.parse(ask.request.body ?? '') as unknown),
		/** Queues answers for the next asks. */
		answer(...answers: (Answer | (() => Answer | Promise<Answer>))[]) {
			for (const answer of answers)
				queue.push(typeof answer === 'function' ? answer : () => answer);
		},
		fetch: (async (path, request) => {
			asks.push({ path, request });
			const queued = queue.shift();
			const { status, body } = queued ? await queued() : usual(request);
			return { status, text: async () => (body === undefined ? '' : JSON.stringify(body)) };
		}) as Fetch,
	};
	const usual = (request: HttpRequest): Answer => {
		const { room } = JSON.parse(request.body ?? '{}') as { room?: string };
		if (server.where === null) return { status: 200, body: { room: null } };
		if (room === server.where) return { status: 200, body: { room } };
		return { status: 200, body: { room: server.where, ticket: `wt-${++tickets}` } };
	};
	return server;
}

/**
 * Sockets the test opens, answers and closes as the server would. Each answers the heartbeat until
 * the test makes it deaf.
 */
function fakeSockets() {
	const opened: {
		readonly path: string;
		readonly frames: string[];
		/** How the stay closed it: a code, null for none, or undefined while it hasn't. */
		closedWith: number | null | undefined;
		deaf: boolean;
		open(): void;
		receive(message: object | string): void;
		close(code: number, reason?: string): void;
	}[] = [];
	const openSocket: OpenSocket = (path, events) => {
		const socket = {
			path,
			frames: [] as string[],
			closedWith: undefined as number | null | undefined,
			deaf: false,
			open: () => events.open(),
			receive: (message: object | string) =>
				events.message(typeof message === 'string' ? message : JSON.stringify(message)),
			close: (code: number, reason = '') => events.close(code, reason),
		};
		opened.push(socket);
		return {
			send: (text) => {
				socket.frames.push(text);
				if (text === '{"t":"hb"}' && !socket.deaf) socket.receive({ t: 'hb_ack' });
			},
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
		code: null,
		seq,
		step: 0,
		hostId: OWNER,
		players: [
			{
				id: OWNER,
				name: 'Luna',
				role: 'player',
				platform: 'web',
				avatar: null,
				character: null,
				level: 4,
			},
			{
				id: SOL,
				name: 'Sol',
				role: 'player',
				platform: 'discord',
				avatar: null,
				character: null,
				level: 2,
			},
		],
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
		...changes,
	};
}

const SERVER_TIME = 1_793_551_000_000;

/** A stream screen's welcome: the owner's room, watched, with no private view. */
function welcome(seq = 5, changes: Partial<RoomView> = {}): Welcome {
	return {
		t: 'welcome',
		you: OWNER,
		seq,
		serverTime: SERVER_TIME,
		view: view(seq, changes),
		private: null,
		online: [OWNER, SOL],
		watch: true,
	};
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** The messages a socket sent, but the clock's pings and the heartbeats. */
const sent = (socket: { readonly frames: readonly string[] }): unknown[] =>
	socket.frames
		.map((frame) => JSON.parse(frame) as { t: string })
		.filter((message) => message.t !== 'ping' && message.t !== 'hb');

interface SetUpOptions {
	readonly server?: ReturnType<typeof fakeServer>;
	readonly openSocket?: OpenSocket;
	readonly random?: () => number;
	/** Sees each error an ask fails with. */
	readonly onError?: (error: unknown) => void;
}

async function setUp({ server = fakeServer(), openSocket, random, onError }: SetUpOptions = {}) {
	const clock = fakeClock();
	const sockets = fakeSockets();
	const client = createApiClient(server.fetch);
	const api: ApiClient = {
		send: (request, session) =>
			client.send(request, session).catch((error: unknown) => {
				onError?.(error);
				throw error;
			}),
	};
	const stay = createStreamStay({
		key: KEY,
		api,
		openSocket: openSocket ?? sockets.openSocket,
		timers: clock.timers,
		now: clock.now,
		random: random ?? (() => 0),
	});
	const states: StreamStayState[] = [];
	stay.subscribe((state) => states.push(state));
	const messages: ServerMessage[] = [];
	stay.onMessage((message) => messages.push(message));
	await settle();
	return {
		clock,
		server,
		sockets,
		stay,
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

describe('createStreamStay', () => {
	describe('asking where to go', () => {
		it('asks with the key and no session, waits, and asks again after the waiting pace', async () => {
			const server = fakeServer();
			server.where = null;
			const { stay, sockets, advance } = await setUp({ server });
			expect(server.asks.map((ask) => ask.path)).toEqual([ASK]);
			expect(server.asks[0]?.request.headers).not.toHaveProperty('Authorization');
			expect(server.bodies()).toEqual([{ key: KEY }]);
			expect(stay.state).toEqual({ phase: 'waiting' });
			await advance(OBS_ASK_WAITING_MS - 1);
			expect(server.asks).toHaveLength(1);
			await advance(1);
			expect(server.bodies()).toEqual([{ key: KEY }, { key: KEY }]);
			expect(sockets.opened).toHaveLength(0);
		});

		it("goes to its owner's room: opens its socket with the watch ticket, and is in once welcomed", async () => {
			const { stay, sockets, enter } = await setUp();
			expect(sockets.opened.map((socket) => socket.path)).toEqual([obsSocketPath(ROOM_ID, 'wt-1')]);
			expect(stay.state).toEqual({ phase: 'waiting' });
			enter();
			expect(stay.state).toEqual({
				phase: 'in',
				room: {
					you: OWNER,
					seq: 5,
					view: view(5),
					private: null,
					online: [OWNER, SOL],
					watch: true,
				},
			});
		});

		it('asks again after the showing pace, naming the room it shows, and keeps it', async () => {
			const { server, sockets, stay, enter, advance } = await setUp();
			enter();
			await advance(OBS_ASK_SHOWING_MS - 1);
			expect(server.asks).toHaveLength(1);
			await advance(1);
			expect(server.bodies()[1]).toEqual({ key: KEY, room: ROOM_ID });
			expect(sockets.opened).toHaveLength(1);
			expect(sockets.last().closedWith).toBeUndefined();
			expect(stay.state.phase).toBe('in');
			await advance(OBS_ASK_SHOWING_MS);
			expect(server.bodies()[2]).toEqual({ key: KEY, room: ROOM_ID });
		});

		it('follows its owner to another room, and waits once they are in none', async () => {
			const { server, sockets, stay, enter, advance } = await setUp();
			enter();
			server.where = OTHER_ID;
			await advance(OBS_ASK_SHOWING_MS);
			expect(sockets.opened[0]?.closedWith).toBe(1000);
			expect(sockets.last().path).toBe(obsSocketPath(OTHER_ID, 'wt-2'));
			// Nothing of the room it left shows while the next one opens.
			expect(stay.state).toEqual({ phase: 'waiting' });
			enter(welcome(9, { id: OTHER_ID }));
			expect(stay.state.phase === 'in' && stay.state.room.view.id).toBe(OTHER_ID);

			server.where = null;
			await advance(OBS_ASK_SHOWING_MS);
			expect(sockets.last().closedWith).toBe(1000);
			expect(stay.state).toEqual({ phase: 'waiting' });
			await advance(OBS_ASK_WAITING_MS - 1);
			expect(server.asks).toHaveLength(3);
			await advance(1);
			expect(server.asks).toHaveLength(4);
		});

		it('fails an ask that takes longer than its step, and asks again at the pace', async () => {
			const server = fakeServer();
			server.answer(() => new Promise<Answer>(() => {}));
			const { stay, sockets, advance } = await setUp({ server });
			await advance(OPENING_STEP_MS);
			expect(stay.state).toEqual({ phase: 'waiting' });
			expect(server.asks).toHaveLength(1);
			await advance(OBS_ASK_WAITING_MS);
			expect(server.asks).toHaveLength(2);
			expect(sockets.opened).toHaveLength(1);
		});
	});

	describe('when the room closes it', () => {
		it.each([
			[4012, 'not_live'],
			[4003, 'not_member'],
		])(
			'goes back to asking after %i (%s), keeping the room shown meanwhile',
			async (code, reason) => {
				const { server, sockets, stay, enter, advance } = await setUp();
				enter();
				const shown = stay.state;
				sockets.last().receive({ t: 'err', code: reason });
				sockets.last().close(code, reason);
				expect(stay.state).toBe(shown);
				await advance(firstMs - 1);
				expect(server.asks).toHaveLength(1);
				await advance(1);
				// It shows the room no more: its socket is gone, so it names none.
				expect(server.bodies()[1]).toEqual({ key: KEY });
				expect(sockets.last().path).toBe(obsSocketPath(ROOM_ID, 'wt-2'));
				expect(stay.state).toBe(shown);
				enter(welcome(8));
				expect(stay.state.phase === 'in' && stay.state.room.seq).toBe(8);
			},
		);

		it('goes back to asking after any other close', async () => {
			const codes = Object.keys(CLOSE_CODES).map(Number);
			expect(codes).toContain(1006);
			for (const code of codes) {
				const { server, sockets, enter, advance } = await setUp();
				enter();
				sockets.last().close(code);
				await advance(firstMs);
				expect(server.bodies()[1]).toEqual({ key: KEY });
				expect(sockets.opened).toHaveLength(2);
			}
		});

		// A screen past the room's limit is closed as `replaced`: screens would push each other out
		// over and over if each came back at once.
		it('waits the showing pace after another screen of its owner took its place (4009 replaced)', async () => {
			const { server, sockets, stay, enter, advance } = await setUp();
			enter();
			const shown = stay.state;
			sockets.last().close(4009, 'replaced');
			await advance(OBS_ASK_SHOWING_MS - 1);
			expect(server.asks).toHaveLength(1);
			expect(stay.state).toBe(shown);
			await advance(1);
			expect(server.bodies()[1]).toEqual({ key: KEY });
			expect(sockets.opened).toHaveLength(2);
			enter();
			sockets.last().close(1006);
			await advance(firstMs);
			expect(server.asks).toHaveLength(3);
		});

		it('goes back to asking when its socket goes dead', async () => {
			const { server, sockets, stay, enter, advance } = await setUp();
			enter();
			sockets.last().deaf = true;
			await advance(HEARTBEAT_INTERVAL_MS);
			expect(sockets.last().frames).toContain('{"t":"hb"}');
			expect(server.asks).toHaveLength(2);
			await advance(HEARTBEAT_ANSWER_MS);
			expect(sockets.opened[0]?.closedWith).toBeNull();
			expect(stay.state.phase).toBe('in');
			await advance(firstMs);
			expect(server.bodies().at(-1)).toEqual({ key: KEY });
			expect(sockets.opened).toHaveLength(2);
		});

		it('waits longer each time a socket is lost before its welcome, and starts over after one', async () => {
			const { server, sockets, enter, advance } = await setUp();
			const asksAfter = async (ms: number) => {
				const before = server.asks.length;
				await advance(ms - 1);
				expect(server.asks).toHaveLength(before);
				await advance(1);
				expect(server.asks).toHaveLength(before + 1);
			};
			sockets.last().close(1006);
			await asksAfter(firstMs * 2);
			sockets.last().close(1006);
			await asksAfter(firstMs * 4);
			for (let lost = 0; lost < 5; lost += 1) {
				sockets.last().close(1006);
				await advance(maxMs);
			}
			sockets.last().close(1006);
			await asksAfter(maxMs);
			enter();
			sockets.last().close(1006);
			await asksAfter(firstMs);
		});

		it("adds the backoff's random part to each wait", async () => {
			const { server, sockets, enter, advance } = await setUp({ random: () => 0.5 });
			enter();
			sockets.last().close(1006);
			await advance(firstMs + RECONNECT_BACKOFF.jitterMs / 2 - 1);
			expect(server.asks).toHaveLength(1);
			await advance(1);
			expect(server.asks).toHaveLength(2);
		});

		it('ignores an answer on its way for a socket that was lost meanwhile', async () => {
			const server = fakeServer();
			const { sockets, stay, enter, advance } = await setUp({ server });
			enter();
			let answer: (value: Answer) => void = () => {};
			server.answer(() => new Promise<Answer>((resolve) => (answer = resolve)));
			await advance(OBS_ASK_SHOWING_MS);
			sockets.last().close(1006);
			answer({ status: 200, body: { room: ROOM_ID } });
			await advance(0);
			await advance(firstMs);
			expect(server.bodies().at(-1)).toEqual({ key: KEY });
			expect(sockets.opened).toHaveLength(2);
			expect(stay.state.phase).toBe('in');
		});
	});

	describe('a failed ask', () => {
		it('stops for good when the link no longer works', async () => {
			const server = fakeServer();
			const { sockets, stay, enter, advance } = await setUp({ server });
			enter();
			server.answer({ status: 404, body: { error: 'bad_link' } });
			await advance(OBS_ASK_SHOWING_MS);
			expect(stay.state).toEqual({ phase: 'bad_link' });
			expect(sockets.last().closedWith).toBe(1000);
			await advance(OBS_ASK_SHOWING_MS * 10);
			expect(server.asks).toHaveLength(2);
		});

		it('stops for good when the first ask finds the link no longer works', async () => {
			const server = fakeServer();
			server.answer({ status: 404, body: { error: 'bad_link' } });
			const { stay, sockets, advance } = await setUp({ server });
			expect(stay.state).toEqual({ phase: 'bad_link' });
			await advance(OBS_ASK_WAITING_MS * 10);
			expect(server.asks).toHaveLength(1);
			expect(sockets.opened).toHaveLength(0);
		});

		const failures: [string, Answer | (() => Answer)][] = [
			[
				'no connection',
				() => {
					throw new TypeError('Failed to fetch');
				},
			],
			['too many tickets', { status: 429, body: { error: 'too_many_tickets' } }],
			['maintenance', { status: 503, body: { error: 'maintenance' } }],
			['a server error', { status: 500, body: { error: 'internal' } }],
			['a code it doesn’t know', { status: 418, body: { error: 'teapot' } }],
			['an answer off the shape', { status: 200, body: { room: null, ticket: 'wt-x' } }],
		];

		it.each(failures)(
			'keeps the room shown after %s, and asks again after the showing pace',
			async (_, failure) => {
				const server = fakeServer();
				const { sockets, stay, enter, advance } = await setUp({ server });
				enter();
				const shown = stay.state;
				server.answer(failure);
				await advance(OBS_ASK_SHOWING_MS);
				expect(server.asks).toHaveLength(2);
				expect(stay.state).toBe(shown);
				expect(sockets.last().closedWith).toBeUndefined();
				await advance(OBS_ASK_SHOWING_MS - 1);
				expect(server.asks).toHaveLength(2);
				await advance(1);
				expect(server.bodies()[2]).toEqual({ key: KEY, room: ROOM_ID });
				expect(sockets.opened).toHaveLength(1);
			},
		);

		it.each(failures)(
			'keeps waiting after %s, and asks again after the waiting pace',
			async (_, failure) => {
				const server = fakeServer();
				server.answer(failure);
				const { sockets, stay, advance } = await setUp({ server });
				expect(stay.state).toEqual({ phase: 'waiting' });
				await advance(OBS_ASK_WAITING_MS - 1);
				expect(server.asks).toHaveLength(1);
				await advance(1);
				expect(server.asks).toHaveLength(2);
				expect(sockets.opened).toHaveLength(1);
			},
		);

		it('keeps the room shown when it can’t ask after a loss, and asks again at the showing pace', async () => {
			const server = fakeServer();
			const { sockets, stay, enter, advance } = await setUp({ server });
			enter();
			const shown = stay.state;
			sockets.last().close(1006);
			server.answer({ status: 429, body: { error: 'too_many_tickets' } });
			await advance(firstMs);
			expect(server.asks).toHaveLength(2);
			expect(stay.state).toBe(shown);
			await advance(OBS_ASK_SHOWING_MS - 1);
			expect(server.asks).toHaveLength(2);
			await advance(1);
			expect(server.bodies()[2]).toEqual({ key: KEY });
			expect(sockets.opened).toHaveLength(2);
		});
	});

	describe('in the room', () => {
		it("keeps the room as a member's stay does: each change, the server's clock, and a fresh welcome after a gap", async () => {
			const { sockets, stay, messages, enter } = await setUp();
			expect(stay.clock.now()).toBeNull();
			enter();
			expect(stay.clock.now()).toBe(SERVER_TIME);
			const next = { t: 'state', seq: 6, cid: null, by: SOL, events: [], view: view(6) };
			sockets.last().receive(next);
			expect(stay.state.phase === 'in' && stay.state.room.seq).toBe(6);
			sockets.last().receive({ ...next, seq: 8, view: view(8) });
			expect(sent(sockets.last())).toContainEqual({ t: 'hello' });
			sockets.last().receive({ t: 'presence', online: [OWNER] });
			expect(stay.state.phase === 'in' && stay.state.room.online).toEqual([OWNER]);
			expect(messages.map((message) => message.t)).toEqual([
				'welcome',
				'state',
				'state',
				'presence',
			]);
		});

		it('sends no action, no walk, no overdue nudge and no view, even in a phase long overdue', async () => {
			const { sockets, enter, advance } = await setUp();
			const game = { id: 'quiz', phase: 'question', deadline: SERVER_TIME - 60_000, view: {} };
			enter(welcome(5, { game }));
			sockets.last().receive({ t: 'walk', id: SOL, pos: [1, 2] });
			await advance(OVERDUE_NUDGE.afterMs * 4 + OVERDUE_NUDGE.jitterMs);
			const types = sockets.last().frames.map((frame) => (JSON.parse(frame) as { t: string }).t);
			expect(types.length).toBeGreaterThan(0);
			for (const type of types) expect(['ping', 'hb', 'hello', 'on_air']).toContain(type);
		});

		it('says whether OBS is on air: at once in the room, again after each welcome, never the same twice', async () => {
			const { sockets, stay, enter, advance } = await setUp();
			stay.onAir(true);
			expect(sockets.last().frames).toEqual([]);
			enter();
			expect(sent(sockets.last())).toEqual([{ t: 'on_air', on: true }]);
			stay.onAir(true);
			expect(sent(sockets.last())).toHaveLength(1);
			stay.onAir(false);
			expect(sent(sockets.last())).toEqual([
				{ t: 'on_air', on: true },
				{ t: 'on_air', on: false },
			]);
			// A fresh welcome on the same socket: the room may have forgotten it.
			sockets.last().receive(welcome(6));
			expect(sent(sockets.last()).at(-1)).toEqual({ t: 'on_air', on: false });
			// A new socket.
			stay.onAir(true);
			sockets.last().close(1006);
			await advance(firstMs);
			expect(sockets.opened).toHaveLength(2);
			enter();
			expect(sent(sockets.last())).toEqual([{ t: 'on_air', on: true }]);
		});

		// OBS hides a source that's not in view as a browser hides a tab, and its timers slow down.
		it('checks its socket at once when asked, as the page shows again: a dead one goes back to asking', async () => {
			const { server, sockets, stay, enter, advance } = await setUp();
			stay.onAir(true);
			enter();
			stay.checkNow();
			expect(sockets.last().frames).toContain('{"t":"hb"}');
			expect(sent(sockets.last()).at(-1)).toEqual({ t: 'hello' });
			// The fresh welcome hears OBS's word again.
			sockets.last().receive(welcome(6));
			expect(sent(sockets.last()).at(-1)).toEqual({ t: 'on_air', on: true });
			sockets.last().deaf = true;
			stay.checkNow();
			await advance(HEARTBEAT_ANSWER_MS);
			expect(sockets.opened[0]?.closedWith).toBeNull();
			await advance(firstMs);
			expect(server.bodies().at(-1)).toEqual({ key: KEY });
			expect(sockets.opened).toHaveLength(2);
		});

		it('checks nothing, and asks nothing, when asked with no socket', async () => {
			const server = fakeServer();
			server.where = null;
			const { stay, sockets, advance } = await setUp({ server });
			stay.checkNow();
			await advance(0);
			expect(server.asks).toHaveLength(1);
			expect(sockets.opened).toHaveLength(0);
		});

		it('says nothing of OBS until it’s told', async () => {
			const { sockets, enter } = await setUp();
			enter();
			expect(sent(sockets.last())).toEqual([]);
		});
	});

	describe('stopping', () => {
		it('lets go of the socket, and asks nothing again', async () => {
			const { server, sockets, stay, enter, advance } = await setUp();
			enter();
			stay.stop();
			expect(sockets.last().closedWith).toBe(1000);
			await advance(OBS_ASK_SHOWING_MS * 10);
			expect(server.asks).toHaveLength(1);
			stay.onAir(true);
			expect(sent(sockets.last())).toEqual([]);
		});

		it('ignores an answer that comes after it stopped', async () => {
			const server = fakeServer();
			let answer: (value: Answer) => void = () => {};
			server.answer(() => new Promise<Answer>((resolve) => (answer = resolve)));
			const { sockets, stay, advance } = await setUp({ server });
			stay.stop();
			answer({ status: 200, body: { room: ROOM_ID, ticket: 'wt-1' } });
			await advance(OBS_ASK_WAITING_MS * 10);
			expect(sockets.opened).toHaveLength(0);
			expect(server.asks).toHaveLength(1);
		});
	});

	describe('privacy', () => {
		afterEach(() => {
			vi.restoreAllMocks();
		});

		it('logs nothing, and no state, error or request’s address holds the key or a ticket', async () => {
			const logs = (['debug', 'info', 'log', 'warn', 'error'] as const).map((method) =>
				vi.spyOn(console, method),
			);
			const server = fakeServer();
			const errors: unknown[] = [];
			let refused = false;
			const sockets = fakeSockets();
			const { stay, states, advance } = await setUp({
				server,
				onError: (error) => errors.push(error),
				openSocket: (path, events) => {
					if (!refused) {
						refused = true;
						throw new Error(`The address ${path} is invalid`);
					}
					return sockets.openSocket(path, events);
				},
			});
			// A refused socket, failed asks of every kind, a socket that drops, and an off-shape answer
			// holding a ticket.
			server.answer(
				() => {
					throw new TypeError(`Failed to fetch ${KEY}`);
				},
				{ status: 500, body: { error: 'internal' } },
				{ status: 200, body: { room: null, ticket: 'wt-secret' } },
			);
			await advance(firstMs * 2);
			await advance(OBS_ASK_SHOWING_MS);
			await advance(OBS_ASK_SHOWING_MS);
			await advance(OBS_ASK_SHOWING_MS);
			expect(server.asks).toHaveLength(5);
			sockets.last().open();
			sockets.last().receive(welcome());
			sockets.last().close(4003, 'not_member');
			await advance(firstMs);
			server.answer({ status: 404, body: { error: 'bad_link' } });
			await advance(OBS_ASK_SHOWING_MS);
			expect(stay.state).toEqual({ phase: 'bad_link' });

			for (const log of logs) expect(log).not.toHaveBeenCalled();
			expect(errors.length).toBeGreaterThanOrEqual(4);
			const messages = errors.map((error) =>
				error instanceof Error ? `${error.name}: ${error.message}` : String(error),
			);
			const told = JSON.stringify(states);
			const addresses = server.asks.map((ask) => ask.path);
			for (const secret of [KEY, 'wt-']) {
				expect(told).not.toContain(secret);
				for (const message of messages) expect(message).not.toContain(secret);
				for (const address of addresses) expect(address).not.toContain(secret);
			}
			for (const socket of sockets.opened) expect(socket.path).not.toContain(KEY);
		});
	});
});
