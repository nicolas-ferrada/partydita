import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { audienceLetterKey } from './audienceLetter';
import { CARO } from './fixtures';

/** Word 2 on turn 22, after the seat asked for a P on turn 21, as the contract's example key. */
const asked = {
	round: 2,
	turn: 22,
	last: { kind: 'letter', by: AUDIENCE_SEAT, letter: 'p', hits: 1 },
} as const;

describe('the key of the audience’s vote under its seat’s letter', () => {
	it('is the seat’s turn’s, the one before the turn on screen, of the same word', () => {
		expect(audienceLetterKey(asked)).toBe('2:21');
		expect(audienceLetterKey({ ...asked, round: 3, turn: 30 })).toBe('3:29');
	});

	it('is the same whether the letter is in the word or not', () => {
		expect(audienceLetterKey({ ...asked, last: { ...asked.last, hits: 0 } })).toBe('2:21');
	});

	it('is none under a move that isn’t the seat’s letter', () => {
		expect(audienceLetterKey({ ...asked, last: { ...asked.last, by: CARO } })).toBeNull();
		expect(
			audienceLetterKey({ ...asked, last: { kind: 'timeout', by: AUDIENCE_SEAT } }),
		).toBeNull();
		const guess = { kind: 'guess', by: CARO, text: 'POLAR STAR', right: false, points: 0 } as const;
		expect(audienceLetterKey({ ...asked, last: guess })).toBeNull();
		expect(audienceLetterKey({ ...asked, last: null })).toBeNull();
	});
});
