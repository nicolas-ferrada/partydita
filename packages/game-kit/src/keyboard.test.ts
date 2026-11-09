import { describe, expect, it } from 'vitest';
import { keyboardCover } from './keyboard';

describe('keyboardCover', () => {
	it('is none while the whole page shows', () => {
		expect(keyboardCover({ layoutHeight: 844, visibleTop: 0, visibleHeight: 844 })).toBe(0);
	});

	it('is the page’s foot the keyboard covers, by the visible part', () => {
		// A phone turned sideways, its keyboard taking about half the screen.
		expect(keyboardCover({ layoutHeight: 390, visibleTop: 0, visibleHeight: 190.4 })).toBe(200);
	});

	it('follows the visible part as the browser moves it down the page', () => {
		expect(keyboardCover({ layoutHeight: 390, visibleTop: 120, visibleHeight: 190 })).toBe(80);
		expect(keyboardCover({ layoutHeight: 390, visibleTop: 200, visibleHeight: 190 })).toBe(0);
	});

	it('is none where the page itself shrinks with the keyboard', () => {
		expect(keyboardCover({ layoutHeight: 190, visibleTop: 0, visibleHeight: 190 })).toBe(0);
	});
});
