import { describe, expect, it } from 'vitest';
import {
	FOUNDERS_LEVEL,
	isPractice,
	PEOPLE_TO_COUNT_WITH_BOTS,
	RANKS,
	rankOf,
	type Rank,
} from './progression';

describe('RANKS', () => {
	it('go from bronze to diamond, one every 5 levels from level 1, as the contract lists them', () => {
		expect(RANKS).toEqual([
			{ rank: 'bronze', from: 1 },
			{ rank: 'silver', from: 5 },
			{ rank: 'gold', from: 10 },
			{ rank: 'platinum', from: 15 },
			{ rank: 'diamond', from: 20 },
		]);
	});
});

describe('rankOf', () => {
	it('names the rank of every level from 1 to 100', () => {
		const ranges: readonly (readonly [Rank, number, number])[] = [
			['bronze', 1, 4],
			['silver', 5, 9],
			['gold', 10, 14],
			['platinum', 15, 19],
			['diamond', 20, 100],
		];
		for (const [rank, first, last] of ranges) {
			for (let level = first; level <= last; level++) {
				expect(rankOf(level), `level ${level}`).toBe(rank);
			}
		}
	});

	it('starts each rank at its first level, the level before it still in the one below', () => {
		RANKS.forEach(({ rank, from }, index) => {
			expect(rankOf(from)).toBe(rank);
			const below = RANKS[index - 1];
			if (below !== undefined) expect(rankOf(from - 1)).toBe(below.rank);
		});
	});

	it('keeps a level past the last rank in it', () => {
		expect(rankOf(1000)).toBe('diamond');
	});
});

describe('FOUNDERS_LEVEL', () => {
	it('is the level the contract makes founders at', () => {
		expect(FOUNDERS_LEVEL).toBe(5);
	});
});

describe('isPractice', () => {
	it('is a game with bots and fewer people than the contract counts', () => {
		expect(PEOPLE_TO_COUNT_WITH_BOTS).toBe(2);
		expect(isPractice({ people: 1, bots: 1 })).toBe(true);
		expect(isPractice({ people: 1, bots: 3 })).toBe(true);
	});

	it('isn’t a game of enough people, with bots or not', () => {
		expect(isPractice({ people: 2, bots: 1 })).toBe(false);
		expect(isPractice({ people: 5, bots: 3 })).toBe(false);
		expect(isPractice({ people: 2, bots: 0 })).toBe(false);
	});

	it('isn’t a game without bots, however few play it', () => {
		expect(isPractice({ people: 1, bots: 0 })).toBe(false);
	});
});
