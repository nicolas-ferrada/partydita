import type { AudienceVote } from '@partydita/protocol';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { audienceLetterKey } from './audienceLetter';
import { CARO } from './fixtures';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

/** The seat's letter P, asked as the vote's most voted. */
const asked = {
	alphabet: ALPHABET,
	last: { kind: 'letter', by: AUDIENCE_SEAT, letter: 'p', hits: 1 },
} as const;

const vote = (change: Partial<AudienceVote> = {}): AudienceVote => ({
	game: 'hidden_word',
	key: '2:9',
	counts: [0, 0, 3],
	value: ALPHABET.indexOf('p'),
	...change,
});

describe('the audience’s letter', () => {
	it('is the room’s last vote where it’s the seat’s letter the turn’s last move asked for', () => {
		expect(audienceLetterKey(vote(), asked)).toBe('2:9');
		expect(audienceLetterKey(vote({ key: 'any key' }), asked)).toBe('any key');
	});

	it('reads the letter by its place in the view’s alphabet, Ñ included', () => {
		const spanish = 'abcdefghijklmnñopqrstuvwxyz';
		const view = { alphabet: spanish, last: { ...asked.last, letter: 'ñ' } };
		expect(audienceLetterKey(vote({ value: spanish.indexOf('ñ') }), view)).toBe('2:9');
		expect(audienceLetterKey(vote({ value: spanish.indexOf('n') }), view)).toBeNull();
	});

	it('is none for another game’s vote, or a vote for another letter', () => {
		expect(audienceLetterKey(vote({ game: 'quiz' }), asked)).toBeNull();
		expect(audienceLetterKey(vote({ game: 'shuffle' }), asked)).toBeNull();
		expect(audienceLetterKey(vote({ value: ALPHABET.indexOf('q') }), asked)).toBeNull();
		expect(audienceLetterKey(vote({ value: ALPHABET.length }), asked)).toBeNull();
	});

	it('is none while the room holds its last vote back, or has none', () => {
		expect(audienceLetterKey(null, asked)).toBeNull();
	});

	it('is none under a move that isn’t the seat’s letter', () => {
		const theirs = { alphabet: ALPHABET, last: { ...asked.last, by: CARO } };
		expect(audienceLetterKey(vote(), theirs)).toBeNull();
		const timeout = { alphabet: ALPHABET, last: { kind: 'timeout', by: AUDIENCE_SEAT } } as const;
		expect(audienceLetterKey(vote(), timeout)).toBeNull();
		expect(audienceLetterKey(vote(), { alphabet: ALPHABET, last: null })).toBeNull();
	});
});
