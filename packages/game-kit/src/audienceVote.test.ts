import type { AudienceVote } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { audienceVoteIn } from './audienceVote';

/** Trivia's audience voted B on question 4, 16 of 25. */
const LAST: AudienceVote = { game: 'quiz', key: '4', counts: [5, 16, 3, 1], value: 1 };

describe('audienceVoteIn', () => {
	it('gives the seat’s option and its share of every vote, for the game and key it’s asked of', () => {
		expect(audienceVoteIn(LAST, { game: 'quiz', key: '4' })).toEqual({ value: 1, percent: 64 });
	});

	it('gives nothing for another game’s vote, or another key’s', () => {
		expect(audienceVoteIn(LAST, { game: 'dilemma', key: '4' })).toBeNull();
		expect(audienceVoteIn(LAST, { game: 'quiz', key: '3' })).toBeNull();
		expect(audienceVoteIn(LAST, { game: 'quiz', key: '' })).toBeNull();
	});

	it('gives nothing while the room holds the last vote back, or before the first', () => {
		expect(audienceVoteIn(null, { game: 'quiz', key: '4' })).toBeNull();
	});

	it('rounds the share to a whole percent, a half up', () => {
		const share = (counts: readonly number[], value: number): number | undefined =>
			audienceVoteIn({ ...LAST, counts, value }, { game: 'quiz', key: '4' })?.percent;
		expect(share([2, 1], 0)).toBe(67);
		expect(share([2, 1], 1)).toBe(33);
		expect(share([1, 7], 0)).toBe(13);
		expect(share([3, 3], 1)).toBe(50);
		expect(share([4], 0)).toBe(100);
	});

	it('says 0% where nobody voted, or the seat’s option has no count', () => {
		const vote = { game: 'quiz', key: '4' };
		expect(audienceVoteIn({ ...LAST, counts: [0, 0], value: 0 }, vote)?.percent).toBe(0);
		expect(audienceVoteIn({ ...LAST, counts: [], value: 0 }, vote)?.percent).toBe(0);
		expect(audienceVoteIn({ ...LAST, counts: [2, 3], value: 4 }, vote)).toEqual({
			value: 4,
			percent: 0,
		});
	});
});
