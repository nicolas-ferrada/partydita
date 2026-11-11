// The stats' card's numbers, from the server's counts as they came: the plays with every question
// right as a whole percent of every play, and a bar for each number of right answers, the most
// first, each as long as its plays against the most any had, today's marked.
import { describe, expect, it } from 'vitest';
import { barsOf, perfectPercent } from './dailyStats';
import { STATS } from './fixtures';

describe('perfectPercent', () => {
	it('is the plays with every question right, as a whole percent of every play', () => {
		expect(perfectPercent({ ...STATS, played: 9, perfect: 2 })).toBe(22);
		expect(perfectPercent({ ...STATS, played: 8, perfect: 1 })).toBe(13);
		expect(perfectPercent({ ...STATS, played: 4, perfect: 4 })).toBe(100);
		expect(perfectPercent({ ...STATS, played: 3, perfect: 0 })).toBe(0);
	});

	it('is 0 before any play', () => {
		expect(perfectPercent({ ...STATS, played: 0, perfect: 0 })).toBe(0);
	});
});

describe('barsOf', () => {
	it('draws every number of right answers, the most first, against the most any had', () => {
		// [0, 1, 1, 3, 2, 2]: none with 0 right, three with 3 right.
		expect(barsOf(STATS, null)).toEqual([
			{ hits: 5, plays: 2, length: 2 / 3, today: false },
			{ hits: 4, plays: 2, length: 2 / 3, today: false },
			{ hits: 3, plays: 3, length: 1, today: false },
			{ hits: 2, plays: 1, length: 1 / 3, today: false },
			{ hits: 1, plays: 1, length: 1 / 3, today: false },
			{ hits: 0, plays: 0, length: 0, today: false },
		]);
	});

	it('marks today’s', () => {
		expect(barsOf(STATS, 4).filter(({ today }) => today)).toEqual([
			{ hits: 4, plays: 2, length: 2 / 3, today: true },
		]);
	});

	it('draws each at its shortest before any play', () => {
		const bars = barsOf({ ...STATS, dist: [0, 0, 0, 0, 0, 0] }, null);
		expect(bars.map(({ length }) => length)).toEqual([0, 0, 0, 0, 0, 0]);
	});
});
