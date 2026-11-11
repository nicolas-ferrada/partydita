// A finished Daily Trivia as its result shows it: from the play's own result, each question's
// answer, the player's own wrong one where it's known, none where the time ran out and right or
// wrong alone for one answered before a resume, with what the play gave; and from today's status,
// each question's answer and right or wrong alone, with nothing of what it gave.
import type { DailyResult } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { finishedOfResult, finishedOfStatus } from './dailyFinished';
import { statusAfter } from './dailyStatus';
import { RESULT } from './fixtures';

const options = ['North', 'South', 'East', 'West'];
const reviewed = (
	pick: number,
	correct: number,
	right: boolean,
): DailyResult['results'][number] => ({
	cat: 'geo',
	catName: 'Geography',
	text: 'Which way?',
	options,
	pick,
	correct,
	right,
	points: right ? 900 : pick === -2 ? null : 0,
});

describe('finishedOfResult', () => {
	it('keeps the server’s numbers and what the play gave', () => {
		const finished = finishedOfResult(RESULT);
		expect(finished).toMatchObject({
			day: 14,
			endsAt: RESULT.endsAt,
			mask: RESULT.mask,
			hits: 4,
			score: 3870,
			streak: 4,
			stats: RESULT.stats,
			progress: RESULT.progress,
		});
		expect(finished.review).toHaveLength(5);
	});

	it('reviews each question with its answer, and the player’s own where it was wrong', () => {
		const { review } = finishedOfResult({
			...RESULT,
			results: [
				reviewed(0, 0, true),
				reviewed(3, 1, false),
				reviewed(-1, 2, false),
				reviewed(-2, 3, false),
				reviewed(-2, 0, true),
			],
		});
		expect(review).toEqual([
			{
				catName: 'Geography',
				text: 'Which way?',
				answer: 'North',
				right: true,
				yours: null,
				unanswered: false,
			},
			// Wrong, its pick known.
			{ ...review[0], answer: 'South', right: false, yours: 'West', unanswered: false },
			// The time ran out.
			{ ...review[0], answer: 'East', right: false, yours: null, unanswered: true },
			// Answered before a resume: right or wrong alone.
			{ ...review[0], answer: 'West', right: false, yours: null, unanswered: false },
			{ ...review[0], answer: 'North', right: true, yours: null, unanswered: false },
		]);
	});
});

describe('finishedOfStatus', () => {
	it('reviews each question with its answer and right or wrong alone, with nothing it gave', () => {
		const finished = finishedOfStatus(statusAfter(RESULT));
		expect(finished).toMatchObject({
			day: 14,
			endsAt: RESULT.endsAt,
			mask: RESULT.mask,
			hits: 4,
			score: 3870,
			streak: 4,
			stats: RESULT.stats,
			progress: null,
		});
		expect(finished.review.map(({ right }) => right)).toEqual([true, true, false, true, true]);
		expect(finished.review[2]).toEqual({
			catName: 'Category 3',
			text: 'Question text 3?',
			answer: 'B3',
			right: false,
			yours: null,
			unanswered: false,
		});
	});
});
