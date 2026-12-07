// Today's Daily Trivia for its card: asked once the player may play and again as the screen opens,
// never on a timer and never before the terms are accepted, naming the server's channel an Activity
// runs in; hidden where the server has none; kept as it was through a failure; forgotten as the
// player can no longer play; and shown at once as a play finishes.
import { NetworkError } from '@partydita/core';
import type { ActivityChannel, DailyLocale } from '@partydita/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDailyStatus, isFinished, rightAt, statusAfter, type DailyCard } from './dailyStatus';
import { fail, fakeServer, ok, RESULT, TODAY, type Answer } from './fixtures';

/** Whether the player may play, as a store, set by the test. */
function readiness(initial: boolean) {
	let state = initial;
	const runs = new Set<(ready: boolean) => void>();
	return {
		subscribe(run: (ready: boolean) => void) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		set(next: boolean) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

function setUp({
	ready = false,
	answer = (): Answer | 'pending' => ok(TODAY),
	lang = 'en' as DailyLocale,
	channel = undefined as ActivityChannel | undefined,
} = {}) {
	const server = fakeServer(answer);
	const may = readiness(ready);
	const store = createDailyStatus({ session: server, ready: may, lang: () => lang, channel });
	const shown: DailyCard[] = [];
	store.subscribe((card) => shown.push(card));
	return { server, may, store, shown };
}

const settled = () => new Promise((done) => setTimeout(done, 0));

afterEach(() => {
	vi.useRealTimers();
});

describe('createDailyStatus', () => {
	it('asks nothing before the player may play, terms included, and asks once they may', async () => {
		const { server, may, store } = setUp();
		await settled();
		expect(server.sent).toEqual([]);
		expect(store.state).toEqual({ kind: 'unknown' });
		may.set(true);
		await settled();
		expect(server.sent).toEqual([{ method: 'GET', path: '/api/daily?lang=en', body: undefined }]);
		expect(store.state).toEqual({ kind: 'today', status: TODAY });
	});

	it('asks in the language on screen', async () => {
		const { server } = setUp({ ready: true, lang: 'es' });
		await settled();
		expect(server.sent.map(({ path }) => path)).toEqual(['/api/daily?lang=es']);
	});

	it('asks in Portuguese where that’s the Daily Trivia’s language', async () => {
		const { server } = setUp({ ready: true, lang: 'pt' });
		await settled();
		expect(server.sent.map(({ path }) => path)).toEqual(['/api/daily?lang=pt']);
	});

	it('names the Discord server’s channel the Activity runs in, on every ask, where it runs in one', async () => {
		const channel = { guildId: '1100000000000000001', channelId: '1200000000000000002' };
		const { server, store } = setUp({ ready: true, channel });
		await settled();
		await store.ask();
		expect(server.sent.map(({ path }) => path)).toEqual([
			'/api/daily?lang=en&guild=1100000000000000001&channel=1200000000000000002',
			'/api/daily?lang=en&guild=1100000000000000001&channel=1200000000000000002',
		]);
	});

	it('never asks again by itself, however long the page stays', async () => {
		vi.useFakeTimers();
		const { server } = setUp({ ready: true });
		await vi.advanceTimersByTimeAsync(48 * 60 * 60 * 1000);
		expect(server.sent).toHaveLength(1);
	});

	it('asks again as the screen opens, shows what it says, and says how it went', async () => {
		const started = {
			...TODAY,
			played: { mask: 1, hits: 1, score: 900, streak: 4, step: 2, questions: [] },
		};
		let answer: Answer = ok(TODAY);
		const { server, store } = setUp({ ready: true, answer: () => answer });
		await settled();
		answer = ok(started);
		await expect(store.ask()).resolves.toEqual({ kind: 'today', status: started });
		expect(store.state).toEqual({ kind: 'today', status: started });
		expect(server.sent).toHaveLength(2);
	});

	it('hides the card where the server has no Daily Trivia', async () => {
		const { store } = setUp({ ready: true, answer: () => fail(404, 'no_daily') });
		await settled();
		expect(store.state).toEqual({ kind: 'off' });
		await expect(store.ask()).resolves.toEqual({ kind: 'off' });
	});

	it('keeps what it had through a failure, and tells the screen that asked why', async () => {
		let answer: Answer = ok(TODAY);
		const { store } = setUp({ ready: true, answer: () => answer });
		await settled();
		answer = fail(500, 'internal');
		await expect(store.ask()).resolves.toEqual({
			kind: 'note',
			text: 'failure.unexpected',
			retry: true,
		});
		expect(store.state).toEqual({ kind: 'today', status: TODAY });
		answer = fail(503, 'maintenance');
		await expect(store.ask()).resolves.toEqual({ kind: 'maintenance' });
		expect(store.state).toEqual({ kind: 'today', status: TODAY });
	});

	it('says no connection where the server can’t be reached', async () => {
		const server = {
			send: () => Promise.reject(new NetworkError()),
		};
		const store = createDailyStatus({
			session: server,
			ready: readiness(true),
			lang: () => 'en',
			channel: undefined,
		});
		await expect(store.ask()).resolves.toEqual({
			kind: 'note',
			text: 'failure.offline',
			retry: true,
		});
		expect(store.state).toEqual({ kind: 'unknown' });
	});

	it('forgets it as the player can no longer play, and a late answer shows nothing', async () => {
		const { server, may, store } = setUp({ ready: true, answer: () => 'pending' });
		expect(server.pending).toHaveLength(1);
		may.set(false);
		expect(store.state).toEqual({ kind: 'unknown' });
		server.pending[0]?.settle(ok(TODAY));
		await settled();
		expect(store.state).toEqual({ kind: 'unknown' });
	});

	it('shows only the latest ask’s answer', async () => {
		const { server, store } = setUp({ ready: true, answer: () => 'pending' });
		void store.ask();
		const [first, second] = server.pending;
		second?.settle(ok({ ...TODAY, streak: 5 }));
		await settled();
		first?.settle(ok(TODAY));
		await settled();
		expect(store.state).toEqual({ kind: 'today', status: { ...TODAY, streak: 5 } });
	});

	it('shows a finished play at once, with no call, over an older answer on its way', async () => {
		const { server, store } = setUp({ ready: true, answer: () => 'pending' });
		store.finished(RESULT);
		expect(store.state).toEqual({ kind: 'today', status: statusAfter(RESULT) });
		server.pending[0]?.settle(ok(TODAY));
		await settled();
		expect(store.state).toEqual({ kind: 'today', status: statusAfter(RESULT) });
		expect(server.sent).toHaveLength(1);
	});

	it('hides the card where a play met no Daily Trivia', async () => {
		const { store } = setUp({ ready: true });
		await settled();
		store.off();
		expect(store.state).toEqual({ kind: 'off' });
	});

	it('takes nothing from a play while the player may not play', () => {
		const { store } = setUp();
		store.finished(RESULT);
		store.off();
		expect(store.state).toEqual({ kind: 'unknown' });
	});
});

describe('statusAfter', () => {
	it('is the status a finished play leaves, its answers by the right option’s place', () => {
		expect(statusAfter(RESULT)).toEqual({
			day: 14,
			endsAt: RESULT.endsAt,
			played: {
				mask: RESULT.mask,
				hits: 4,
				score: 3870,
				streak: 4,
				step: 5,
				questions: RESULT.results.map((each) => ({
					cat: each.cat,
					catName: each.catName,
					text: each.text,
					answer: each.options[each.correct],
				})),
			},
			streak: 4,
			stats: RESULT.stats,
		});
	});
});

describe('isFinished', () => {
	const played = (step: number) => ({
		...TODAY,
		played: { mask: 1, hits: 1, score: 900, streak: 4, step, questions: [] },
	});

	it('is false before today’s play starts and while it isn’t finished', () => {
		expect(isFinished(TODAY)).toBe(false);
		expect(isFinished(played(0))).toBe(false);
		expect(isFinished(played(4))).toBe(false);
	});

	it('is true once every question of it is closed', () => {
		expect(isFinished(played(5))).toBe(true);
		expect(isFinished(statusAfter(RESULT))).toBe(true);
	});
});

describe('rightAt', () => {
	it('reads each question’s bit, the first question’s the lowest', () => {
		expect([0, 1, 2, 3, 4].map((index) => rightAt(0b10110, index))).toEqual([
			false,
			true,
			true,
			false,
			true,
		]);
		expect(rightAt(0, 0)).toBe(false);
		expect(rightAt(0b11111, 4)).toBe(true);
	});
});
