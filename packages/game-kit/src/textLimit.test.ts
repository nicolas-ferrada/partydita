import { describe, expect, it } from 'vitest';
import { fitText } from './textLimit';

describe('fitText', () => {
	it('keeps a text that fits as it is', () => {
		expect(fitText('', 5)).toBe('');
		expect(fitText('ñandú', 5)).toBe('ñandú');
		expect(fitText('pingüino', 40)).toBe('pingüino');
	});

	it('counts UTF-16 code units, as the server does', () => {
		// "ñ", "á" and "ü" typed as one letter each are one unit; an emoji is two.
		expect(fitText('mañana', 4)).toBe('maña');
		expect(fitText('ab😀', 4)).toBe('ab😀');
		expect(fitText('abc😀', 4)).toBe('abc');
	});

	it('never splits a letter from its accent, nor an emoji in two', () => {
		// "é" written as "e" and a combining accent: two units, one letter.
		expect(fitText('cafés', 4)).toBe('caf');
		expect(fitText('cafés', 5)).toBe('café');
		expect(fitText('ok👍🏽', 4)).toBe('ok');
		expect(fitText('ok👍🏽', 6)).toBe('ok👍🏽');
	});

	it('is empty where nothing fits', () => {
		expect(fitText('hola', 0)).toBe('');
		expect(fitText('😀', 1)).toBe('');
	});
});
