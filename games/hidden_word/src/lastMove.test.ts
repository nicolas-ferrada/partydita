import { describe, expect, it } from 'vitest';
import { CARO } from './fixtures';
import { lastLineOf } from './lastMove';

describe('the last move’s line', () => {
	it('says a letter that’s there, how many times, uppercase', () => {
		expect(lastLineOf({ kind: 'letter', by: CARO, letter: 'o', hits: 1 })).toEqual({
			text: 'last.letterOne',
			letter: 'O',
			count: 1,
			missed: false,
		});
		expect(lastLineOf({ kind: 'letter', by: CARO, letter: 'ñ', hits: 3 })).toEqual({
			text: 'last.letterMany',
			letter: 'Ñ',
			count: 3,
			missed: false,
		});
	});

	it('says a mistake: a letter that isn’t there, a wrong word and the clock', () => {
		expect(lastLineOf({ kind: 'letter', by: CARO, letter: 'x', hits: 0 })).toEqual({
			text: 'last.letterNone',
			letter: 'X',
			count: 0,
			missed: true,
		});
		expect(
			lastLineOf({ kind: 'guess', by: CARO, text: 'POLAR STAR', right: false, points: 0 }),
		).toEqual({ text: 'last.guess', word: 'POLAR STAR', missed: true });
		expect(lastLineOf({ kind: 'timeout', by: CARO })).toEqual({
			text: 'last.timeout',
			missed: true,
		});
	});

	it('says nothing of a right word, which ends the word rather than the turn', () => {
		expect(
			lastLineOf({ kind: 'guess', by: CARO, text: 'POLAR BEAR', right: true, points: 6 }),
		).toBeNull();
	});
});
