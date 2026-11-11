// One opening of the Daily Trivia's screen, on a fake clock and a fake server: its start, each
// question read alone until the server's reading time has passed, then open for the time to answer;
// a pick sent once as its place on screen; none sent as the time runs out, and never before; the
// result, which the card shows and which renews the session after a level up; a day with none;
// failures; and nothing the player picks or the server sends to continue a play in any log.
import type { Timers } from '@partydita/core';
import type { DailyStatus, DailyStep } from '@partydita/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDailyPlay, waitsOnServer, type DailyAsking } from './dailyPlay';
import type { DailyAsked, DailyCard } from './dailyStatus';
import { fail, fakeServer, ok, question, RESULT, TODAY, type Answer, type Sent } from './fixtures';

/** A clock and its timers that move only as the test says. */
function fakeClock() {
	let time = 1000;
	let ids = 0;
	const due = new Map<number, { readonly at: number; readonly run: () => void }>();
	const timers: Timers = {
		setTimeout(run, ms) {
			ids += 1;
			due.set(ids, { at: time + ms, run });
			return ids;
		},
		clearTimeout(id) {
			due.delete(id);
		},
	};
	return {
		now: () => time,
		timers,
		pending: () => due.size,
		/** Moves the clock on by `ms`, running each timer as its time comes. */
		advance(ms: number) {
			const end = time + ms;
			for (;;) {
				const [first] = [...due.entries()]
					.filter(([, each]) => each.at <= end)
					.sort(([, a], [, b]) => a.at - b.at);
				if (first === undefined) break;
				due.delete(first[0]);
				time = first[1].at;
				first[1].run();
			}
			time = end;
		},
	};
}

/** Today's status as the card has it, which the screen asks for again. */
function statusStore(card: DailyCard, asked: () => Promise<DailyAsked>) {
	return {
		state: card,
		ask: vi.fn(asked),
		finished: vi.fn(),
		off: vi.fn(),
	};
}

const settled = () => new Promise((done) => setTimeout(done, 0));

/** The answers a play's calls get, in order, the status's apart. */
function setUp({
	card = { kind: 'today', status: TODAY } as DailyCard,
	asked = (): Promise<DailyAsked> => Promise.resolve({ kind: 'today', status: TODAY }),
	answers = [] as (Answer | 'pending')[],
	lang = 'en' as 'en' | 'es',
} = {}) {
	const clock = fakeClock();
	const queue = [...answers];
	const server = fakeServer(() => queue.shift() ?? 'pending');
	const status = statusStore(card, asked);
	const renew = vi.fn(() => Promise.resolve(true));
	const onMaintenance = vi.fn();
	const play = createDailyPlay({
		status,
		session: { send: server.send, renew },
		lang: () => lang,
		timers: clock.timers,
		now: clock.now,
		onMaintenance,
	});
	return { clock, server, status, renew, onMaintenance, play, queue };
}

const asking = (shown: unknown): DailyAsking => {
	expect(shown).toMatchObject({ kind: 'question' });
	return shown as DailyAsking;
};

const answered = (sent: readonly Sent[]) =>
	sent.filter(({ path }) => path === '/api/daily/answer').map(({ body }) => body);

afterEach(() => {
	vi.restoreAllMocks();
});

describe('opening the screen', () => {
	it('shows today’s start at once from the card, and asks for the status again', async () => {
		const later: DailyStatus = { ...TODAY, streak: 4 };
		const { play, status } = setUp({
			asked: () => Promise.resolve({ kind: 'today', status: later }),
		});
		expect(play.state).toEqual({ kind: 'start', status: TODAY, starting: false });
		play.open();
		expect(status.ask).toHaveBeenCalledTimes(1);
		await settled();
		expect(play.state).toEqual({ kind: 'start', status: later, starting: false });
	});

	it('says it loads while the card knows nothing yet, then shows the start', async () => {
		const { play } = setUp({ card: { kind: 'unknown' } });
		expect(play.state).toEqual({ kind: 'loading' });
		expect(waitsOnServer(play.state)).toBe(true);
		play.open();
		await settled();
		expect(play.state).toEqual({ kind: 'start', status: TODAY, starting: false });
		expect(waitsOnServer(play.state)).toBe(false);
	});

	it('says there’s no Daily Trivia today where the server has none', async () => {
		const { play } = setUp({ asked: () => Promise.resolve({ kind: 'off' }) });
		play.open();
		await settled();
		expect(play.state).toEqual({ kind: 'off' });
		expect(setUp({ card: { kind: 'off' } }).play.state).toEqual({ kind: 'off' });
	});

	it('says why the status failed where it has nothing else to show, and asks again on a retry', async () => {
		let asked: DailyAsked = { kind: 'note', text: 'failure.offline', retry: true };
		const { play, status } = setUp({
			card: { kind: 'unknown' },
			asked: () => Promise.resolve(asked),
		});
		play.open();
		await settled();
		expect(play.state).toEqual({ kind: 'failed', note: asked });
		asked = { kind: 'today', status: TODAY };
		play.retry();
		expect(play.state).toEqual({ kind: 'loading' });
		await settled();
		expect(status.ask).toHaveBeenCalledTimes(2);
		expect(play.state).toEqual({ kind: 'start', status: TODAY, starting: false });
	});

	it('keeps the card’s start through a failed status, its "Play" still working', async () => {
		const { play } = setUp({
			asked: () => Promise.resolve({ kind: 'note', text: 'failure.offline', retry: true }),
		});
		play.open();
		await settled();
		expect(play.state).toEqual({ kind: 'start', status: TODAY, starting: false });
	});

	it('shows the maintenance screen where the status meets it with nothing to show, which asks again', async () => {
		const { play, status, onMaintenance } = setUp({
			card: { kind: 'unknown' },
			asked: () => Promise.resolve({ kind: 'maintenance' }),
		});
		play.open();
		await settled();
		expect(onMaintenance).toHaveBeenCalledTimes(1);
		expect(play.state).toEqual({ kind: 'loading' });
		await onMaintenance.mock.calls[0]?.[0]();
		expect(status.ask).toHaveBeenCalledTimes(2);
	});
});

describe('a question', () => {
	it('starts today’s play in the language on screen, once, from "Play"', async () => {
		const { play, server } = setUp({ lang: 'es', answers: ['pending'] });
		play.play();
		play.play();
		expect(play.state).toEqual({ kind: 'start', status: TODAY, starting: true });
		expect(waitsOnServer(play.state)).toBe(true);
		expect(server.sent).toEqual([
			{ method: 'POST', path: '/api/daily/start', body: { lang: 'es' } },
		]);
	});

	it('is read alone until the server’s reading time has passed since it came, then opens', async () => {
		const { play, clock } = setUp({ answers: [ok(question(0, 3000))] });
		play.play();
		await settled();
		const first = asking(play.state);
		expect(first).toMatchObject({ open: false, picked: null, closed: false });
		expect(first.question).toEqual(question(0, 3000));
		expect(first.closesAt).toBe(clock.now() + 3000 + 20_000);
		clock.advance(2999);
		expect(asking(play.state).open).toBe(false);
		clock.advance(1);
		expect(asking(play.state)).toMatchObject({ open: true, closed: false });
	});

	it('opens at once with no reading time', async () => {
		const { play } = setUp({ answers: [ok(question(0, 0))] });
		play.play();
		await settled();
		expect(asking(play.state).open).toBe(true);
	});

	it('takes no pick while it’s read', async () => {
		const { play, server, clock } = setUp({ answers: [ok(question(0))] });
		play.play();
		await settled();
		expect(play.pick(0)).toBe(false);
		clock.advance(2000);
		expect(play.pick(1)).toBe(false);
		expect(answered(server.sent)).toEqual([]);
	});

	it('sends the place picked once, as shown, with the question’s state, and nothing for a second press', async () => {
		const { play, server, clock } = setUp({ answers: [ok(question(0)), 'pending'] });
		play.play();
		await settled();
		clock.advance(3000);
		expect(play.pick(2)).toBe(true);
		expect(asking(play.state)).toMatchObject({ picked: 2, closed: true });
		expect(waitsOnServer(play.state)).toBe(true);
		expect(play.pick(2)).toBe(false);
		expect(play.pick(0)).toBe(false);
		clock.advance(60_000);
		expect(answered(server.sent)).toEqual([{ state: 'secret-state-1', choice: 2 }]);
	});

	it('takes no place off its options', async () => {
		const { play, server, clock } = setUp({ answers: [ok(question(0))] });
		play.play();
		await settled();
		clock.advance(3000);
		expect(play.pick(4)).toBe(false);
		expect(play.pick(-1)).toBe(false);
		expect(answered(server.sent)).toEqual([]);
		expect(asking(play.state).closed).toBe(false);
	});

	it('sends no pick as the time runs out, never before, and the next question comes as the server answers', async () => {
		const { play, server, clock } = setUp({
			answers: [ok(question(0)), 'pending'],
		});
		play.play();
		await settled();
		clock.advance(3000 + 20_000 - 1);
		expect(answered(server.sent)).toEqual([]);
		expect(asking(play.state).closed).toBe(false);
		clock.advance(1);
		expect(answered(server.sent)).toEqual([{ state: 'secret-state-1', choice: null }]);
		expect(asking(play.state)).toMatchObject({ picked: null, closed: true });
		server.pending[0]?.settle(ok(question(1)));
		await settled();
		expect(asking(play.state)).toMatchObject({ open: false, picked: null, closed: false });
		expect(asking(play.state).question.index).toBe(1);
	});

	it('starts the next question’s clocks from its own arrival', async () => {
		const { play, server, clock } = setUp({ answers: [ok(question(0)), 'pending'] });
		play.play();
		await settled();
		clock.advance(3000);
		play.pick(0);
		clock.advance(700);
		server.pending[0]?.settle(ok(question(1, 2500)));
		await settled();
		const next = asking(play.state);
		expect(next.closesAt).toBe(clock.now() + 2500 + 20_000);
		clock.advance(2499);
		expect(asking(play.state).open).toBe(false);
		clock.advance(1);
		expect(asking(play.state).open).toBe(true);
	});
});

describe('a whole play', () => {
	/** Plays the five questions, picking `picks[i]` or letting its time run out (null). */
	async function playAll(picks: readonly (number | null)[], last: DailyStep = RESULT) {
		const steps = [1, 2, 3, 4].map((index) => ok(question(index)));
		const set = setUp({ answers: [ok(question(0)), ...steps, ok(last)] });
		set.play.play();
		await settled();
		for (const pick of picks) {
			if (pick === null) set.clock.advance(23_000);
			else {
				set.clock.advance(3000);
				expect(set.play.pick(pick)).toBe(true);
			}
			await settled();
		}
		return set;
	}

	it('answers five in a row, then shows the result, which the card shows too', async () => {
		const { play, server, status, renew, clock } = await playAll([0, 1, null, 3, 0]);
		expect(play.state).toEqual({ kind: 'result', result: RESULT });
		expect(answered(server.sent)).toEqual([
			{ state: 'secret-state-1', choice: 0 },
			{ state: 'secret-state-2', choice: 1 },
			{ state: 'secret-state-3', choice: null },
			{ state: 'secret-state-4', choice: 3 },
			{ state: 'secret-state-5', choice: 0 },
		]);
		expect(status.finished).toHaveBeenCalledWith(RESULT);
		expect(renew).not.toHaveBeenCalled();
		expect(clock.pending()).toBe(0);
		expect(waitsOnServer(play.state)).toBe(false);
	});

	it('renews the session once after a play that raised the player’s level', async () => {
		const up = { ...RESULT, progress: { ...RESULT.progress, levelFrom: 4, level: 5, into: 2 } };
		const { renew } = await playAll([0, 0, 0, 0, 0], up);
		expect(renew).toHaveBeenCalledTimes(1);
	});

	it('shows the result a start answers, as resuming a play whose last question was open', async () => {
		const { play, status } = setUp({ answers: [ok(RESULT)] });
		play.play();
		await settled();
		expect(play.state).toEqual({ kind: 'result', result: RESULT });
		expect(status.finished).toHaveBeenCalledWith(RESULT);
	});

	it('logs and reports nothing the player picks or the server sends to continue a play', async () => {
		const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
			vi.spyOn(console, method).mockImplementation(() => {}),
		);
		const unhandled = vi.fn();
		process.on('unhandledRejection', unhandled);
		try {
			await playAll([2, null, 1, 3, 0]);
			const failing = setUp({ answers: [ok(question(0)), fail(400, 'bad_state')] });
			failing.play.play();
			await settled();
			failing.clock.advance(3000);
			failing.play.pick(1);
			await settled();
			expect(failing.play.state).toMatchObject({ kind: 'failed' });
			await settled();
			for (const log of logs) expect(log).not.toHaveBeenCalled();
			expect(unhandled).not.toHaveBeenCalled();
		} finally {
			process.off('unhandledRejection', unhandled);
		}
	});
});

describe('failures', () => {
	it('hides the Daily Trivia where a play meets none', async () => {
		const { play, status } = setUp({ answers: [fail(404, 'no_daily')] });
		play.play();
		await settled();
		expect(play.state).toEqual({ kind: 'off' });
		expect(status.off).toHaveBeenCalledTimes(1);
	});

	it('says why a call failed, with "Try again", which asks for the status again', async () => {
		const { play, status, clock } = setUp({ answers: [ok(question(0)), fail(500, 'internal')] });
		play.play();
		await settled();
		clock.advance(3000);
		play.pick(1);
		await settled();
		expect(play.state).toEqual({
			kind: 'failed',
			note: { kind: 'note', text: 'failure.unexpected', retry: true },
		});
		play.retry();
		await settled();
		expect(status.ask).toHaveBeenCalledTimes(1);
		expect(play.state).toEqual({ kind: 'start', status: TODAY, starting: false });
	});

	it('shows the maintenance screen, whose "Try again" sends the same answer again', async () => {
		const { play, server, clock, onMaintenance, queue } = setUp({
			answers: [ok(question(0)), fail(503, 'maintenance')],
		});
		play.play();
		await settled();
		clock.advance(3000);
		play.pick(3);
		await settled();
		expect(onMaintenance).toHaveBeenCalledTimes(1);
		queue.push(ok(question(1)));
		await onMaintenance.mock.calls[0]?.[0]();
		await settled();
		expect(answered(server.sent)).toEqual([
			{ state: 'secret-state-1', choice: 3 },
			{ state: 'secret-state-1', choice: 3 },
		]);
		expect(asking(play.state).question.index).toBe(1);
	});
});

describe('closing the screen', () => {
	it('shows nothing more and stops its clocks, so no answer goes', async () => {
		const { play, server, clock } = setUp({ answers: [ok(question(0))] });
		play.play();
		await settled();
		play.stop();
		clock.advance(60_000);
		expect(answered(server.sent)).toEqual([]);
		expect(clock.pending()).toBe(0);
	});

	it('still tells the card and the session of a result that comes after', async () => {
		const up = { ...RESULT, progress: { ...RESULT.progress, levelFrom: 4, level: 5, into: 2 } };
		const { play, server, status, renew, clock } = setUp({ answers: [ok(question(0)), 'pending'] });
		play.play();
		await settled();
		clock.advance(3000);
		play.pick(0);
		play.stop();
		server.pending[0]?.settle(ok(up));
		await settled();
		expect(status.finished).toHaveBeenCalledWith(up);
		expect(renew).toHaveBeenCalledTimes(1);
		expect(asking(play.state).closed).toBe(true);
	});
});
