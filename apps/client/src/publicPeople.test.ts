import { ApiError, translator } from '@partydita/core';
import type { PublicPeople } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	createPeopleWatch,
	PEOPLE_REFRESH_MS,
	playingNow,
	type PeopleCounts,
} from './publicPeople';

/** The server's answers, one per ask, in order, and the timers the test runs by hand. */
function setUp(answers: (() => Promise<PublicPeople>)[]) {
	let asked = 0;
	const timers = new Map<number, () => void>();
	let next = 1;
	const watch = createPeopleWatch({
		session: {
			send: (() => {
				const answer = answers[asked] ?? answers[answers.length - 1];
				asked += 1;
				return answer?.() ?? Promise.reject(new Error('no answer'));
			}) as never,
		},
		timers: {
			setInterval: ((run: () => void, ms: number) => {
				expect(ms).toBe(PEOPLE_REFRESH_MS);
				timers.set(next, run);
				return next++;
			}) as never,
			clearInterval: ((timer: number) => void timers.delete(timer)) as never,
		},
	});
	const seen: (PeopleCounts | undefined)[] = [];
	watch.subscribe((now) => seen.push(now));
	return {
		watch,
		seen,
		asked: () => asked,
		timers,
		tick: () => {
			for (const run of timers.values()) run();
		},
	};
}

const answer = (people: PeopleCounts) => () => Promise.resolve({ people });
const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('createPeopleWatch', () => {
	it('asks as it starts, and again every while, until it stops, which drops the counts', async () => {
		const { watch, asked, tick, timers } = setUp([
			answer({ es: 12, en: 0 }),
			answer({ es: 13, en: 1 }),
		]);
		expect(watch.state).toBeUndefined();
		const stop = watch.watch();
		await settled();
		expect(watch.state).toEqual({ es: 12, en: 0 });
		tick();
		await settled();
		expect(watch.state).toEqual({ es: 13, en: 1 });
		expect(asked()).toBe(2);
		stop();
		expect(watch.state).toBeUndefined();
		expect(timers.size).toBe(0);
	});

	it('shows no counts where they don’t come, never a failure', async () => {
		for (const fails of [
			() => Promise.reject(new ApiError(404, { error: 'not_found' })),
			() => Promise.reject(new Error('offline')),
		]) {
			const { watch } = setUp([fails]);
			watch.watch();
			await settled();
			expect(watch.state).toBeUndefined();
		}
	});

	it('drops counts that come after it stopped, and stale ones as it starts again', async () => {
		let settle: (people: PublicPeople) => void = () => {};
		const held = () => new Promise<PublicPeople>((resolve) => (settle = resolve));
		const { watch } = setUp([held, answer({ es: 2, en: 2 })]);
		const stop = watch.watch();
		stop();
		settle({ people: { es: 9, en: 9 } });
		await settled();
		expect(watch.state).toBeUndefined();
		watch.watch();
		expect(watch.state).toBeUndefined();
		await settled();
		expect(watch.state).toEqual({ es: 2, en: 2 });
	});
});

describe('playingNow', () => {
	const t = translator('en');

	it('says how many play now in full, nobody and one person included', () => {
		expect(playingNow(t, 0)).toBe('Nobody playing now');
		expect(playingNow(t, 1)).toBe('1 person playing now');
		expect(playingNow(t, 12)).toBe('12 people playing now');
	});
});
