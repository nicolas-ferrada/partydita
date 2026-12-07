// One opening of the Daily Trivia's screen, on a fake clock and a fake server: its start, each
// question read alone until the server's reading time has passed, then open for the time to answer;
// a pick sent once as its place on screen; none sent as the time runs out, and never before; the
// result, which the card shows, which renews the session after a level up and which the account's
// shop is told of, for its coins; a day with none; coming back to a play finished or left halfway,
// here or elsewhere; failures, and what the server refuses; leaving a play halfway; and nothing the
// player picks or the server sends to continue a play in any log.
import type { Timers } from '@partydita/core';
import type { DailyLocale, DailyStatus, DailyStep } from '@partydita/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	costsAQuestion,
	createDailyPlay,
	waitsOnServer,
	type DailyAsking,
	type DailyShown,
} from './dailyPlay';
import { statusAfter, type DailyAsked, type DailyCard } from './dailyStatus';
import {
	fail,
	fakeServer,
	HALFWAY,
	OFFLINE,
	ok,
	question,
	RESULT,
	TODAY,
	type Answer,
	type Sent,
} from './fixtures';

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
	lang = 'en' as DailyLocale,
	// Outside an Activity.
	instance = (): Promise<string | undefined> => Promise.resolve(undefined),
} = {}) {
	const clock = fakeClock();
	const queue = [...answers];
	const server = fakeServer(() => queue.shift() ?? 'pending');
	const status = statusStore(card, asked);
	const renew = vi.fn(() => Promise.resolve(true));
	const earned = vi.fn();
	const onMaintenance = vi.fn();
	const onTerms = vi.fn();
	const play = createDailyPlay({
		status,
		session: { send: server.send, renew },
		shop: { earned },
		lang: () => lang,
		instance,
		timers: clock.timers,
		now: clock.now,
		onMaintenance,
		onTerms,
	});
	return { clock, server, status, renew, earned, onMaintenance, onTerms, play, queue };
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
		await settled();
		expect(server.sent).toEqual([
			{ method: 'POST', path: '/api/daily/start', body: { lang: 'es' } },
		]);
	});

	it('starts it in Portuguese where that’s the Daily Trivia’s language', async () => {
		const { play, server } = setUp({ lang: 'pt', answers: ['pending'] });
		play.play();
		await settled();
		expect(server.sent).toEqual([
			{ method: 'POST', path: '/api/daily/start', body: { lang: 'pt' } },
		]);
	});

	it('sends the Activity’s instance with the start inside one', async () => {
		const { play, server } = setUp({
			answers: ['pending'],
			instance: () => Promise.resolve('1209876543'),
		});
		play.play();
		await settled();
		expect(server.sent).toEqual([
			{
				method: 'POST',
				path: '/api/daily/start',
				body: { lang: 'en', discordInstanceId: '1209876543' },
			},
		]);
	});

	it('sends a resume’s start with the instance too, as every start inside an Activity', async () => {
		const { play, server } = setUp({
			card: { kind: 'today', status: HALFWAY },
			answers: ['pending'],
			instance: () => Promise.resolve('1209876543'),
		});
		play.play();
		await settled();
		expect(server.sent.map(({ body }) => body)).toEqual([
			{ lang: 'en', discordInstanceId: '1209876543' },
		]);
	});

	it('sends no start where the screen closed while the instance was on its way', async () => {
		let give: (id: string) => void = () => {};
		const { play, server, status } = setUp({
			answers: [ok(question(0))],
			instance: () => new Promise<string>((done) => (give = done)),
		});
		play.play();
		play.stop();
		give('1209876543');
		await settled();
		expect(server.sent).toEqual([]);
		expect(status.ask).not.toHaveBeenCalled();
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
		const { play, server, status, renew, earned, clock } = await playAll([0, 1, null, 3, 0]);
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
		expect(earned.mock.calls).toEqual([[RESULT.progress]]);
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

const starts = (sent: readonly Sent[]) => sent.filter(({ path }) => path === '/api/daily/start');

describe('coming back the same day', () => {
	const PLAYED = statusAfter(RESULT);

	it('opens on a finished play’s result at once from the card, and asks for the status again', async () => {
		const { play, status, server } = setUp({
			card: { kind: 'today', status: PLAYED },
			asked: () => Promise.resolve({ kind: 'today', status: PLAYED }),
		});
		expect(play.state).toEqual({ kind: 'played', status: PLAYED });
		play.open();
		await settled();
		expect(status.ask).toHaveBeenCalledTimes(1);
		expect(play.state).toEqual({ kind: 'played', status: PLAYED });
		expect(server.sent).toEqual([]);
	});

	it('keeps the card’s result through a failed status', async () => {
		const { play } = setUp({
			card: { kind: 'today', status: PLAYED },
			asked: () => Promise.resolve({ kind: 'note', text: 'failure.offline', retry: true }),
		});
		play.open();
		await settled();
		expect(play.state).toEqual({ kind: 'played', status: PLAYED });
	});

	it('offers the next day’s play once the status says the day has ended, with no reload', async () => {
		const tomorrow: DailyStatus = { ...TODAY, day: 15 };
		const { play } = setUp({
			card: { kind: 'today', status: PLAYED },
			asked: () => Promise.resolve({ kind: 'today', status: tomorrow }),
		});
		play.open();
		await settled();
		expect(play.state).toEqual({ kind: 'start', status: tomorrow, starting: false });
	});

	it('opens a play left halfway on its start, whose "Continue" goes on where the server says', async () => {
		const { play, server } = setUp({
			card: { kind: 'today', status: HALFWAY },
			asked: () => Promise.resolve({ kind: 'today', status: HALFWAY }),
			answers: [ok(question(3))],
		});
		expect(play.state).toEqual({ kind: 'start', status: HALFWAY, starting: false });
		play.open();
		await settled();
		play.play();
		await settled();
		expect(server.sent).toEqual([
			{ method: 'POST', path: '/api/daily/start', body: { lang: 'en' } },
		]);
		expect(asking(play.state).question.index).toBe(3);
	});

	it('never offers another start where the status says today’s play is finished', async () => {
		const { play, server } = setUp({
			card: { kind: 'unknown' },
			asked: () => Promise.resolve({ kind: 'today', status: PLAYED }),
		});
		play.open();
		await settled();
		expect(play.state).toEqual({ kind: 'played', status: PLAYED });
		play.play();
		expect(server.sent).toEqual([]);
	});

	it('shows the result once "Try again" asks again after the last answer’s reply was lost', async () => {
		let asked: DailyAsked = { kind: 'today', status: TODAY };
		const steps = [1, 2, 3, 4].map((index) => ok(question(index)));
		const { play, server, clock } = setUp({
			asked: () => Promise.resolve(asked),
			answers: [ok(question(0)), ...steps, OFFLINE],
		});
		play.play();
		await settled();
		for (let index = 0; index < 5; index += 1) {
			clock.advance(3000);
			expect(play.pick(0)).toBe(true);
			await settled();
		}
		expect(play.state).toEqual({
			kind: 'failed',
			note: { kind: 'note', text: 'failure.offline', retry: true },
		});
		// The server got it, and the play is finished there.
		asked = { kind: 'today', status: PLAYED };
		play.retry();
		await settled();
		expect(play.state).toEqual({ kind: 'played', status: PLAYED });
		play.play();
		expect(starts(server.sent)).toHaveLength(1);
	});

	it('shows the result a start meets as already played elsewhere, asking for the status once', async () => {
		const { play, server, status } = setUp({
			asked: () => Promise.resolve({ kind: 'today', status: PLAYED }),
			answers: [fail(409, 'already_played')],
		});
		play.play();
		await settled();
		expect(status.ask).toHaveBeenCalledTimes(1);
		expect(play.state).toEqual({ kind: 'played', status: PLAYED });
		expect(starts(server.sent)).toHaveLength(1);
	});

	it('says it was already played, never "Play", where the status still offers it', async () => {
		const { play, server, status } = setUp({
			asked: () => Promise.resolve({ kind: 'today', status: HALFWAY }),
			answers: [fail(409, 'already_played')],
		});
		play.play();
		await settled();
		expect(play.state).toEqual({ kind: 'over' });
		expect(status.ask).toHaveBeenCalledTimes(1);
		play.play();
		play.retry();
		await settled();
		expect(starts(server.sent)).toHaveLength(1);
		expect(status.ask).toHaveBeenCalledTimes(1);
	});

	it('remembers that day’s play is finished through a failed status and its "Try again"', async () => {
		let asked: DailyAsked = { kind: 'note', text: 'failure.offline', retry: true };
		const { play, server } = setUp({
			asked: () => Promise.resolve(asked),
			answers: [fail(409, 'already_played')],
		});
		play.play();
		await settled();
		expect(play.state).toMatchObject({ kind: 'failed' });
		asked = { kind: 'today', status: HALFWAY };
		play.retry();
		await settled();
		expect(play.state).toEqual({ kind: 'over' });
		expect(starts(server.sent)).toHaveLength(1);
	});

	it('shows where a play moved on from another device stands, which "Continue" resumes', async () => {
		const { play, server, clock, status } = setUp({
			asked: () => Promise.resolve({ kind: 'today', status: HALFWAY }),
			answers: [ok(question(0)), fail(409, 'stale_state'), ok(question(3))],
		});
		play.play();
		await settled();
		clock.advance(3000);
		play.pick(2);
		await settled();
		expect(status.ask).toHaveBeenCalledTimes(1);
		expect(play.state).toEqual({ kind: 'start', status: HALFWAY, starting: false });
		play.play();
		await settled();
		expect(starts(server.sent)).toHaveLength(2);
		expect(asking(play.state).question.index).toBe(3);
	});

	it('shows the result where the play moved on to its end from another device', async () => {
		const { play, clock } = setUp({
			asked: () => Promise.resolve({ kind: 'today', status: PLAYED }),
			answers: [ok(question(0)), fail(409, 'stale_state')],
		});
		play.play();
		await settled();
		clock.advance(3000);
		play.pick(2);
		await settled();
		expect(play.state).toEqual({ kind: 'played', status: PLAYED });
	});
});

describe('what the server refuses', () => {
	it.each([
		[400, 'bad_state'],
		[400, 'bad_choice'],
		[409, 'too_early'],
		[400, 'a_code_this_app_lacks'],
	])('says something went wrong for %i %s, with "Try again"', async (code, error) => {
		const { play, clock } = setUp({ answers: [ok(question(0)), fail(code, error)] });
		play.play();
		await settled();
		clock.advance(3000);
		play.pick(0);
		await settled();
		expect(play.state).toEqual({
			kind: 'failed',
			note: { kind: 'note', text: 'failure.unexpected', retry: true },
		});
	});

	it('says there’s no connection, with "Try again"', async () => {
		const { play } = setUp({ answers: [OFFLINE] });
		play.play();
		await settled();
		expect(play.state).toEqual({
			kind: 'failed',
			note: { kind: 'note', text: 'failure.offline', retry: true },
		});
	});

	it('shows the maintenance screen where a start meets it, whose "Try again" starts again', async () => {
		const { play, server, onMaintenance, queue } = setUp({
			answers: [fail(503, 'maintenance')],
		});
		play.play();
		await settled();
		expect(onMaintenance).toHaveBeenCalledTimes(1);
		queue.push(ok(question(0)));
		await onMaintenance.mock.calls[0]?.[0]();
		await settled();
		expect(starts(server.sent)).toHaveLength(2);
		expect(asking(play.state).question.index).toBe(0);
	});

	it('asks for the current terms where the session lacks them, showing no failure', async () => {
		const { play, onTerms } = setUp({ answers: [fail(409, 'consent_required')] });
		play.play();
		await settled();
		expect(onTerms).toHaveBeenCalledTimes(1);
		expect(play.state).not.toMatchObject({ kind: 'failed' });
	});

	it('shows no failure where the account is gone, which the session forgets', async () => {
		const { play, status, onTerms } = setUp({ answers: [fail(401, 'session_revoked')] });
		play.play();
		await settled();
		expect(play.state).not.toMatchObject({ kind: 'failed' });
		play.stop();
		expect(status.ask).not.toHaveBeenCalled();
		expect(onTerms).not.toHaveBeenCalled();
	});
});

describe('leaving a play halfway', () => {
	it('has the card ask where it stands as the screen closes mid-question, once', async () => {
		const { play, status } = setUp({ answers: [ok(question(0))] });
		play.play();
		await settled();
		play.stop();
		play.stop();
		expect(status.ask).toHaveBeenCalledTimes(1);
	});

	it('waits for an answer on its way before the card asks', async () => {
		const { play, server, status, clock } = setUp({ answers: [ok(question(0)), 'pending'] });
		play.play();
		await settled();
		clock.advance(3000);
		play.pick(0);
		play.stop();
		expect(status.ask).not.toHaveBeenCalled();
		server.pending[0]?.settle(ok(question(1)));
		await settled();
		expect(status.ask).toHaveBeenCalledTimes(1);
	});

	it('asks nothing where no play started, or once it finished', async () => {
		const opened = setUp();
		opened.play.stop();
		expect(opened.status.ask).not.toHaveBeenCalled();
		const finished = setUp({ answers: [ok(RESULT)] });
		finished.play.play();
		await settled();
		finished.play.stop();
		expect(finished.status.ask).not.toHaveBeenCalled();
	});
});

describe('costsAQuestion', () => {
	it('is true while a question shows, or is on its way after "Play"', async () => {
		const { play } = setUp({ answers: [ok(question(0)), 'pending'] });
		expect(costsAQuestion(play.state)).toBe(false);
		play.play();
		expect(costsAQuestion(play.state)).toBe(true);
		await settled();
		expect(costsAQuestion(play.state)).toBe(true);
	});

	it('is false at any other step', () => {
		const steps: DailyShown[] = [
			{ kind: 'loading' },
			{ kind: 'start', status: TODAY, starting: false },
			{ kind: 'result', result: RESULT },
			{ kind: 'played', status: statusAfter(RESULT) },
			{ kind: 'over' },
			{ kind: 'off' },
			{ kind: 'failed', note: { kind: 'note', text: 'failure.offline', retry: true } },
		];
		for (const shown of steps) expect(costsAQuestion(shown), shown.kind).toBe(false);
	});
});
