// The Daily Trivia's one wait, from the press to its start: its code, then today's status, under
// one shape; once the screen showed, nothing of the frame's; and the shape holding the streak's
// place where today's status says the start shows one.
import { describe, expect, it } from 'vitest';
import { dailyWaits, shapeStreak } from './dailyWait';
import { HALFWAY, RESULT, TODAY } from './fixtures';
import { statusAfter } from './dailyStatus';

describe('dailyWaits', () => {
	it('waits while the screen’s code comes, whatever else', () => {
		for (const coming of [undefined, true, false])
			expect(dailyWaits(false, true, coming)).toBe(true);
	});

	it('goes on waiting, the code there, until the screen says what it shows is there', () => {
		// The screen just mounted, under the shape, and hasn't said yet.
		expect(dailyWaits(true, true, undefined)).toBe(true);
		// Today's status is on its way.
		expect(dailyWaits(true, true, true)).toBe(true);
		// It's there: the start, a play left halfway, a result, a day with none or why it failed.
		expect(dailyWaits(true, true, false)).toBe(false);
	});

	it('leaves a wait after the screen showed to the screen, with a shape of its own', () => {
		expect(dailyWaits(true, false, true)).toBe(false);
		expect(dailyWaits(true, false, undefined)).toBe(false);
	});
});

describe('shapeStreak', () => {
	it('holds the streak’s place where today’s start shows one', () => {
		expect(shapeStreak({ kind: 'today', status: TODAY })).toBe(true);
	});

	it('holds none without a streak, before today’s status is known, or once today’s play started', () => {
		expect(shapeStreak({ kind: 'today', status: { ...TODAY, streak: 0 } })).toBe(false);
		expect(shapeStreak({ kind: 'unknown' })).toBe(false);
		expect(shapeStreak({ kind: 'off' })).toBe(false);
		expect(shapeStreak({ kind: 'today', status: HALFWAY })).toBe(false);
		expect(shapeStreak({ kind: 'today', status: statusAfter(RESULT) })).toBe(false);
	});
});
