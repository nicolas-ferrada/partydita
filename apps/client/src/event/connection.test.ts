import { ApiError, NetworkError, type SocketEvents, type Timers } from '@partydita/core';
import { answerEvent, type EventView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createEventConnection, type EventSnapshot } from './connection';

const VIEW: EventView = {
	code: 'ABCDE',
	title: 'The big night',
	locale: 'en',
	phase: 'question',
	index: 0,
	total: 2,
	question: { text: 'Who sings first?', options: ['Ana', 'Leo'], double: false },
	opensAt: 1_000,
	closesAt: 21_000,
	deadline: 21_000,
	hold: false,
	reveal: null,
	top: [],
	players: 0,
};

/** Timers that run only as the test moves the clock. */
function fakeTimers() {
	let now = 0;
	let last = 0;
	const waiting = new Map<number, { at: number; run: () => void }>();
	const timers: Timers = {
		setTimeout(run, ms) {
			last += 1;
			waiting.set(last, { at: now + ms, run });
			return last;
		},
		clearTimeout: (id) => void waiting.delete(id),
	};
	return {
		timers,
		clock: () => now,
		async pass(ms: number) {
			const until = now + ms;
			for (;;) {
				const next = [...waiting].sort((a, b) => a[1].at - b[1].at)[0];
				if (!next || next[1].at > until) break;
				waiting.delete(next[0]);
				now = next[1].at;
				next[1].run();
				await settle();
			}
			now = until;
		},
	};
}

const settle = () => new Promise<void>((resolve) => setImmediate(resolve));

async function connect(ticket: () => Promise<string> = () => Promise.resolve('t')) {
	const time = fakeTimers();
	const sockets: { path: string; events: SocketEvents; sent: string[]; closed: boolean }[] = [];
	const connection = createEventConnection({
		code: 'ABCDE',
		ticket,
		open(path, events) {
			const socket = { path, events, sent: [] as string[], closed: false };
			sockets.push(socket);
			return { send: (text) => socket.sent.push(text), close: () => (socket.closed = true) };
		},
		timers: time.timers,
		random: () => 0,
		clock: time.clock,
	});
	let snapshot!: EventSnapshot;
	connection.subscribe((next) => (snapshot = next));
	await settle();
	const say = (message: object, socket = sockets.length - 1): void =>
		sockets[socket]?.events.message(JSON.stringify(message));
	const welcome = (serverTime = 500_000): void => say({ t: 'welcome', serverTime, view: VIEW });
	return { connection, sockets, time, say, welcome, now: () => snapshot };
}

describe('an event’s connection', () => {
	it('opens with a ticket and shows what the server says', async () => {
		const { sockets, welcome, now } = await connect();
		expect(sockets[0]?.path).toBe('/api/events/ABCDE/ws?ticket=t');
		expect(now().status).toBe('opening');
		welcome();
		expect(now()).toMatchObject({ status: 'open', view: VIEW, me: null });
	});

	it('comes back by itself after a drop, keeping what it showed', async () => {
		const { sockets, time, welcome, now } = await connect();
		welcome();
		sockets[0]?.events.close(1006, '');
		expect(now()).toMatchObject({ status: 'reconnecting', view: VIEW });
		await time.pass(1_000);
		expect(sockets).toHaveLength(2);
		welcome();
		expect(now().status).toBe('open');
	});

	it('stays out where the server closed it for good, until it’s asked to open again', async () => {
		const { connection, sockets, time, welcome, now } = await connect();
		welcome();
		sockets[0]?.events.close(4009, 'replaced');
		await time.pass(60_000);
		expect(now().status).toBe('replaced');
		expect(sockets).toHaveLength(1);
		connection.reopen();
		await settle();
		expect(sockets).toHaveLength(2);
	});

	it('is refused by a token or a key that isn’t taken, and tries again without a network', async () => {
		const refused = await connect(() => Promise.reject(new ApiError(403, { error: 'bad_key' })));
		expect(refused.now().status).toBe('refused');
		const gone = await connect(() =>
			Promise.reject(new ApiError(404, { error: 'event_not_found' })),
		);
		expect(gone.now().status).toBe('gone');
		let tries = 0;
		const offline = await connect(() => {
			tries += 1;
			return tries < 3 ? Promise.reject(new NetworkError()) : Promise.resolve('t');
		});
		await offline.time.pass(5_000);
		expect(tries).toBe(3);
		offline.welcome();
		expect(offline.now().status).toBe('open');
	});

	it('keeps the server’s clock from the message that took the least to come', async () => {
		const { connection, say, welcome } = await connect();
		expect(connection.now()).toBeNull();
		welcome(500_000);
		say({ t: 'state', serverTime: 499_800, view: VIEW });
		expect(connection.now()).toBe(500_000);
		say({ t: 'state', serverTime: 500_050, view: VIEW });
		expect(connection.now()).toBe(500_050);
	});

	it('answers each action by its id, and loses it with the socket', async () => {
		const { connection, sockets, say, welcome } = await connect();
		expect(await connection.act(answerEvent(0, 1))).toBe('lost');
		welcome();
		const taken = connection.act(answerEvent(0, 1));
		const refused = connection.act(answerEvent(0, 1));
		say({ t: 'err', cid: '2', code: 'already_answered' });
		say({ t: 'ack', cid: '1' });
		expect(await taken).toBe('taken');
		expect(await refused).toEqual({ refused: 'already_answered' });
		const lost = connection.act(answerEvent(0, 1));
		sockets[0]?.events.close(1006, '');
		expect(await lost).toBe('lost');
	});

	it('beats, and gives up on a socket that doesn’t answer', async () => {
		const { sockets, time, say, welcome, now } = await connect();
		welcome();
		await time.pass(25_000);
		expect(sockets[0]?.sent).toEqual(['{"t":"hb"}']);
		say({ t: 'hb_ack' });
		await time.pass(20_000);
		expect(now().status).toBe('open');
		await time.pass(14_000);
		expect(sockets[0]?.closed).toBe(true);
		expect(now().status).toBe('reconnecting');
	});

	it('lists the host’s guests in the order they came', async () => {
		const { say, welcome, now } = await connect();
		welcome();
		const [ana, leo, mar] = ['Ana', 'Leo', 'Mar'].map((name) => ({ id: name, name }));
		say({ t: 'people', people: [ana] });
		say({ t: 'people', people: [leo, ana] });
		say({ t: 'people', people: [mar, leo, ana] });
		expect(now().people.map(({ name }) => name)).toEqual(['Ana', 'Leo', 'Mar']);
	});

	it('counts the answers of the question on screen alone', async () => {
		const { say, welcome, now } = await connect();
		welcome();
		say({ t: 'answered', index: 0, count: 3 });
		say({ t: 'answered', index: 1, count: 9 });
		expect(now().answered).toBe(3);
		say({ t: 'state', serverTime: 1, view: { ...VIEW, index: 1 } });
		expect(now().answered).toBe(0);
	});
});
