import { describe, expect, it } from 'vitest';
import { cleanText, textReady, wordsOf } from './text';

describe('a text', () => {
	it('is cleaned as the server counts it', () => {
		expect(cleanText('  un  gato   con botas ')).toBe('un gato con botas');
		// Control characters go first, as the server takes them out.
		expect(cleanText('a\u0007b c\td')).toBe('ab cd');
	});

	it('may be delivered from 3 to 60 characters, with a letter', () => {
		expect(textReady('ab')).toBe(false);
		expect(textReady('  ab  ')).toBe(false);
		expect(textReady('abc')).toBe(true);
		expect(textReady('123')).toBe(false);
		expect(textReady('ñu!')).toBe(true);
		expect(textReady('a'.repeat(60))).toBe(true);
		expect(textReady('a'.repeat(61))).toBe(false);
	});

	it('splits into words on single spaces', () => {
		expect(wordsOf('un gato con botas')).toEqual(['un', 'gato', 'con', 'botas']);
	});
});
