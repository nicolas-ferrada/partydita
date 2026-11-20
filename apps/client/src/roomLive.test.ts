// The room told the player's streamer mode, through a real room connection whose sockets a fake
// room answers: what each socket's address says, and every `room.live` sent and how the room took it.
import {
	createRoomConnection,
	preferenceStorage,
	type KeyValueStore,
	type OpenSocket,
	type RoomConnection,
	type RoomSession,
	type Timers,
} from '@partydita/core';
import {
	ACTION_TIMEOUT_MS,
	RECONNECT_BACKOFF,
	type RoomRef,
	type RoomView,
	type Welcome,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { tellRoomLive } from './roomLive';
import type { RoomsState } from './rooms';
import { createStreamerMode } from './streamerMode';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
const { firstMs, maxMs, jitterMs } = RECONNECT_BACKOFF;

const view = (seq: number): RoomView => ({
	id: ROOM.roomId,
	code: ROOM.code,
	seq,
	step: 0,
	hostId: SOL,
	players: [LUNA, SOL].map((id) => ({
		id,
		name: id === LUNA ? 'Luna' : 'Sol',
		role: 'player' as const,
		platform: 'web' as const,
		avatar: null,
		character: null,
		level: 1,
	})),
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
});

const welcome = (seq: number, inAudience = false): Welcome => ({
	t: 'welcome',
	you: LUNA,
	seq,
	serverTime: Date.UTC(2026, 10, 10, 12),
	view: view(seq),
	private: null,
	online: [LUNA, SOL],
	...(inAudience ? { audience: { points: 0 } } : {}),
});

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
	return {
		timers,
		now: () => now,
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

/** Lets what's on its way settle. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** How the fake room answers a `room.live`: it takes it, or refuses it with a code. */
type Answer = 'taken' | 'silent' | string;

/** A socket the room opened: its address, and each `room.live` it was sent. */
interface FakeSocket {
	readonly path: string;
	readonly lives: boolean[];
	open(): void;
	receive(message: object): void;
	close(code: number): void;
}

/**
 * The device and a player in a room: the device's streamer mode and its storage, the stay's real
 * connection, which reads the mode as each socket opens, and a fake room behind its sockets that
 * answers each `room.live` as `answers` says, in order, and takes it once they run out.
 */
async function setUp({ on = false }: { readonly on?: boolean } = {}) {
	const clock = fakeClock();
	const items = new Map<string, string>();
	const store: KeyValueStore = {
		getItem: (key) => items.get(key) ?? null,
		setItem: (key, value) => {
			items.set(key, value);
		},
	};
	const mode = createStreamerMode(preferenceStorage(() => store));
	mode.set(on);
	const answers: Answer[] = [];
	const sockets: FakeSocket[] = [];
	let seq = 1;
	const openSocket: OpenSocket = (path, events) => {
		const socket: FakeSocket = {
			path,
			lives: [],
			open: () => events.open(),
			receive: (message) => events.message(JSON.stringify(message)),
			close: (code) => events.close(code, ''),
		};
		sockets.push(socket);
		return {
			send(text) {
				const message = JSON.parse(text) as {
					t: string;
					cid?: string;
					type?: string;
					payload?: { on: boolean };
				};
				if (message.t !== 'act' || message.type !== 'room.live') return;
				socket.lives.push(message.payload?.on ?? false);
				const answer = answers.shift() ?? 'taken';
				if (answer === 'silent') return;
				// Answered as the room does, once the message is in, never within the send.
				queueMicrotask(() => {
					if (answer === 'taken') {
						seq += 1;
						socket.receive({
							t: 'state',
							seq,
							cid: message.cid,
							by: LUNA,
							events: [],
							view: view(seq),
						});
					} else socket.receive({ t: 'err', cid: message.cid, code: answer });
				});
			},
			close: () => {},
		};
	};
	const session = {
		state: null,
		renewBeforeTicket: () => Promise.resolve(true),
		send: () => Promise.resolve({ ticket: 'tkt' }),
	} as unknown as RoomSession;
	const connect = (): RoomConnection =>
		createRoomConnection({
			room: ROOM,
			session,
			platform: 'web',
			openSocket,
			timers: clock.timers,
			now: clock.now,
			random: () => 0,
			live: () => mode.on,
		});
	let state: RoomsState = { kind: 'finding', way: 'mine' };
	const runs = new Set<(state: RoomsState) => void>();
	const rooms = {
		subscribe(run: (state: RoomsState) => void) {
			runs.add(run);
			run(state);
			return () => {
				runs.delete(run);
			};
		},
		set(next: RoomsState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
	const stop = tellRoomLive({ mode, rooms, timers: clock.timers, random: () => 0 });
	const last = (): FakeSocket => {
		const socket = sockets.at(-1);
		if (!socket) throw new Error('No socket was opened');
		return socket;
	};
	/** The player gets into the room: a new stay, whose first socket the room welcomes. */
	const enter = async (inAudience = false): Promise<RoomConnection> => {
		const connection = connect();
		rooms.set({ kind: 'room', room: ROOM, way: 'code', connection });
		await settle();
		last().open();
		last().receive(welcome(seq, inAudience));
		await settle();
		return connection;
	};
	return {
		mode,
		items,
		answers,
		sockets,
		rooms,
		stop,
		last,
		enter,
		/** Every `room.live` the room was sent, on any socket. */
		lives: () => sockets.flatMap((socket) => socket.lives),
		/** Moves the time on, and lets what that sets off settle. */
		async advance(ms: number) {
			clock.advance(ms);
			await settle();
		},
		/** The player switches it, and what that sends settles. */
		async switchTo(on: boolean) {
			mode.set(on);
			await settle();
		},
	};
}

const liveIn = (path: string): string | null => new URLSearchParams(path.split('?')[1]).get('live');

describe('tellRoomLive', () => {
	it('says the mode on every socket while it’s on, and sends nothing as the player enters', async () => {
		const { enter, last, lives, advance } = await setUp({ on: true });
		await enter();
		expect(liveIn(last().path)).toBe('1');
		last().close(1006);
		await advance(firstMs);
		expect(liveIn(last().path)).toBe('1');
		expect(lives()).toEqual([]);
	});

	it('says nothing of it on a socket while it’s off', async () => {
		const { enter, last } = await setUp();
		await enter();
		expect(liveIn(last().path)).toBeNull();
	});

	it('tells the room once as the player switches it there, each way', async () => {
		const { enter, switchTo, lives } = await setUp();
		await enter();
		await switchTo(true);
		expect(lives()).toEqual([true]);
		await switchTo(false);
		expect(lives()).toEqual([true, false]);
	});

	it('sends it again after each refusal as too soon, until the room takes it', async () => {
		const { enter, switchTo, answers, lives, advance } = await setUp();
		await enter();
		answers.push('rate_limited', 'rate_limited', 'rate_limited');
		await switchTo(true);
		expect(lives()).toEqual([true]);
		// Not as fast as the room answers: after the contract's backoff, longer each time.
		await advance(firstMs - 1);
		expect(lives()).toEqual([true]);
		await advance(1);
		expect(lives()).toEqual([true, true]);
		await advance(firstMs * 2 - 1);
		expect(lives()).toEqual([true, true]);
		await advance(1);
		expect(lives()).toEqual([true, true, true]);
		await advance(firstMs * 4);
		expect(lives()).toEqual([true, true, true, true]);
		// Taken: nothing more.
		await advance(maxMs * 4);
		expect(lives()).toEqual([true, true, true, true]);
	});

	it('waits no longer than the backoff’s most, however many refusals in a row', async () => {
		const { enter, switchTo, answers, lives, advance } = await setUp();
		await enter();
		answers.push(...Array.from({ length: 8 }, () => 'rate_limited'));
		await switchTo(true);
		for (let wait: number = firstMs; lives().length < 9; wait = Math.min(wait * 2, maxMs)) {
			const before = lives().length;
			await advance(wait);
			expect(lives().length).toBe(before + 1);
		}
		expect(lives()).toEqual(Array.from({ length: 9 }, () => true));
		await advance(maxMs * 4);
		expect(lives()).toHaveLength(9);
	});

	it('sends the latest choice when it sends it again, the room taking that one', async () => {
		const { enter, switchTo, answers, lives, advance } = await setUp();
		await enter();
		answers.push('rate_limited');
		await switchTo(true);
		await switchTo(false);
		await switchTo(true);
		await switchTo(false);
		// Nothing more while it waits: the wait sends the latest.
		expect(lives()).toEqual([true]);
		await advance(firstMs);
		expect(lives()).toEqual([true, false]);
		await advance(maxMs * 4);
		expect(lives()).toEqual([true, false]);
	});

	it('sends a choice made while one is on its way once the room answers that one', async () => {
		const { enter, mode, lives } = await setUp();
		await enter();
		// Both before the room answers the first.
		mode.set(true);
		mode.set(false);
		await settle();
		await settle();
		expect(lives()).toEqual([true, false]);
	});

	it('sends nothing more when the player switches back before the room answers', async () => {
		const { enter, mode, lives } = await setUp();
		await enter();
		mode.set(true);
		mode.set(false);
		mode.set(true);
		await settle();
		await settle();
		expect(lives()).toEqual([true]);
	});

	it('gives up on a refusal for good, as a mode the room doesn’t read', async () => {
		const { enter, switchTo, answers, lives, advance } = await setUp();
		await enter();
		answers.push('bad_live');
		await switchTo(true);
		await advance(maxMs * 4);
		expect(lives()).toEqual([true]);
	});

	it('sends it again with no answer in time, on the socket while it still answers', async () => {
		const { enter, switchTo, answers, lives, last, advance } = await setUp();
		await enter();
		answers.push('silent');
		await switchTo(true);
		expect(lives()).toEqual([true]);
		await advance(ACTION_TIMEOUT_MS);
		// The heartbeat that checks the socket is answered: it still works.
		last().receive({ t: 'hb_ack' });
		await settle();
		expect(lives()).toEqual([true, true]);
	});

	it('tells the room a switch made while it reconnects once it welcomes the player again', async () => {
		const { enter, switchTo, last, lives, advance } = await setUp();
		await enter();
		last().close(1006);
		await switchTo(true);
		expect(lives()).toEqual([]);
		await advance(firstMs);
		// The new socket says it already, and the room is told too, since the socket may have opened
		// before the switch.
		expect(liveIn(last().path)).toBe('1');
		last().open();
		last().receive(welcome(9));
		await settle();
		await settle();
		expect(lives()).toEqual([true]);
	});

	it('tells it again on the next welcome when the socket drops before the answer', async () => {
		const { enter, switchTo, answers, last, lives, advance } = await setUp();
		await enter();
		answers.push('silent');
		await switchTo(true);
		last().close(1006);
		await settle();
		await advance(firstMs + jitterMs);
		last().open();
		last().receive(welcome(9));
		await settle();
		await settle();
		expect(lives()).toEqual([true, true]);
	});

	it('tells nothing from the audience, and tells it once a welcome seats the player', async () => {
		const { enter, switchTo, last, lives } = await setUp();
		await enter(true);
		await switchTo(true);
		expect(lives()).toEqual([]);
		last().receive(welcome(9));
		await settle();
		await settle();
		expect(lives()).toEqual([true]);
	});

	it('tells no room outside one, and the next one’s socket says it', async () => {
		const { switchTo, enter, last, lives } = await setUp();
		await switchTo(true);
		await enter();
		expect(liveIn(last().path)).toBe('1');
		expect(lives()).toEqual([]);
	});

	it('drops what the last stay was waiting for once it ends', async () => {
		const { enter, switchTo, answers, rooms, lives, advance } = await setUp();
		await enter();
		answers.push('rate_limited');
		await switchTo(true);
		rooms.set({ kind: 'finding', way: 'mine' });
		await advance(maxMs * 4);
		expect(lives()).toEqual([true]);
	});

	it('tells nothing more once stopped', async () => {
		const { enter, switchTo, stop, lives } = await setUp();
		await enter();
		stop();
		await switchTo(true);
		expect(lives()).toEqual([]);
	});
});
