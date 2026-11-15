// The column beside a question on a computer: a mark for each of the day's questions, never right
// or wrong, and the streak the start showed, from today's status as it came.
import { describe, expect, it } from 'vitest';
import { marksOf, playingStreak } from './dailySide';
import { HALFWAY, TODAY } from './fixtures';

describe('marksOf', () => {
	it('closes the questions before the one on screen, and leaves the rest to play', () => {
		expect(marksOf(2, 5)).toEqual(['closed', 'closed', 'now', 'toPlay', 'toPlay']);
	});

	it('marks the first question on screen with the rest to play, and the last with all closed', () => {
		expect(marksOf(0, 5)).toEqual(['now', 'toPlay', 'toPlay', 'toPlay', 'toPlay']);
		expect(marksOf(4, 5)).toEqual(['closed', 'closed', 'closed', 'closed', 'now']);
	});

	it('draws as many marks as the day has questions', () => {
		expect(marksOf(1, 3)).toEqual(['closed', 'now', 'toPlay']);
	});
});

describe('playingStreak', () => {
	it("is today's status's streak before today's play", () => {
		expect(playingStreak({ kind: 'today', status: { ...TODAY, streak: 3 } })).toBe(3);
	});

	it('is the streak a play left halfway makes', () => {
		expect(HALFWAY.played.streak).not.toBe(HALFWAY.streak);
		expect(playingStreak({ kind: 'today', status: HALFWAY })).toBe(HALFWAY.played.streak);
	});

	it("is none without today's status", () => {
		expect(playingStreak({ kind: 'unknown' })).toBe(0);
		expect(playingStreak({ kind: 'off' })).toBe(0);
	});
});
