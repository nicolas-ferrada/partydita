import { describe, expect, it } from 'vitest';
import { CRAMPED_UNDER, isCramped, isTight, keyboardCover, TIGHT_UNDER, typesIn } from './keyboard';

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

describe('isCramped', () => {
	it('is so while the player types in what a phone turned sideways leaves over its keyboard', () => {
		// 740×360, 844×390 and 932×430, each with its keyboard open.
		expect(isCramped(true, 180)).toBe(true);
		expect(isCramped(true, 200)).toBe(true);
		expect(isCramped(true, 230)).toBe(true);
	});

	it('is not over a phone’s keyboard held upright', () => {
		// 360×640 and 390×844, each with its keyboard open.
		expect(isCramped(true, 380)).toBe(false);
		expect(isCramped(true, 544)).toBe(false);
	});

	it('starts under its height', () => {
		expect(isCramped(true, CRAMPED_UNDER - 1)).toBe(true);
		expect(isCramped(true, CRAMPED_UNDER)).toBe(false);
	});

	it('is never so while nobody types, however short the visible part', () => {
		expect(isCramped(false, 180)).toBe(false);
	});
});

describe('isTight', () => {
	it('is so while the player types over a phone’s keyboard, held upright or turned sideways', () => {
		expect(isTight(true, 180)).toBe(true);
		// 348×671 and 360×640, each with its keyboard open.
		expect(isTight(true, 377)).toBe(true);
		expect(isTight(true, 380)).toBe(true);
	});

	it('is not where the page shows whole beside a keyboard, nor while nobody types', () => {
		expect(isTight(true, TIGHT_UNDER)).toBe(false);
		expect(isTight(true, 720)).toBe(false);
		expect(isTight(false, 377)).toBe(false);
	});
});

describe('typesIn', () => {
	it('is a text field, of any kind the device’s keyboard types in', () => {
		expect(typesIn({ tagName: 'INPUT', type: 'text' })).toBe(true);
		for (const type of ['search', 'email', 'url', 'tel', 'password', 'number'])
			expect(typesIn({ tagName: 'INPUT', type })).toBe(true);
		expect(typesIn({ tagName: 'TEXTAREA' })).toBe(true);
		expect(typesIn({ tagName: 'DIV', isContentEditable: true })).toBe(true);
	});

	it('is not a control the keyboard doesn’t open for', () => {
		expect(typesIn({ tagName: 'BUTTON', type: 'button' })).toBe(false);
		expect(typesIn({ tagName: 'INPUT', type: 'checkbox' })).toBe(false);
		expect(typesIn({ tagName: 'INPUT', type: 'radio' })).toBe(false);
		expect(typesIn({ tagName: 'DIV', isContentEditable: false })).toBe(false);
	});

	it('is not a field that can only be read', () => {
		expect(typesIn({ tagName: 'INPUT', type: 'text', readOnly: true })).toBe(false);
		expect(typesIn({ tagName: 'TEXTAREA', readOnly: true })).toBe(false);
	});

	it('is nothing where nothing has the focus', () => {
		expect(typesIn(null)).toBe(false);
	});
});
