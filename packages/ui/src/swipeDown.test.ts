import { describe, expect, it } from 'vitest';
import { scrolledToTop, type ScrollingPart } from './swipeDown';

interface Part extends ScrollingPart {
	readonly parentElement: Part | null;
	readonly overflowY: string;
	scrollTop: number;
}

/** A part inside `parent`, scrolling up and down as `overflowY` says, `scrollTop` down. */
const part = (parent: Part | null, overflowY = 'visible', scrollTop = 0): Part => ({
	parentElement: parent,
	overflowY,
	scrollTop,
});

const styleOf = (one: Part) => ({ overflowY: one.overflowY });

describe('scrolledToTop', () => {
	it('is at the top while everything that scrolls from the finger to the sheet shows its top', () => {
		const page = part(null, 'auto', 0);
		const sheet = part(page, 'auto', 0);
		const list = part(sheet, 'scroll', 0);
		const row = part(list);
		expect(scrolledToTop(row, sheet, styleOf)).toBe(true);
	});

	it('is not while the sheet, or a part in it under the finger, is scrolled down', () => {
		const sheet = part(null, 'auto', 40);
		const row = part(sheet);
		expect(scrolledToTop(row, sheet, styleOf)).toBe(false);
		const top = part(null, 'auto', 0);
		const list = part(top, 'overlay', 12);
		expect(scrolledToTop(part(list), top, styleOf)).toBe(false);
	});

	it('reads nothing past the sheet, and nothing a finger can’t scroll', () => {
		const page = part(null, 'auto', 300);
		const sheet = part(page, 'auto', 0);
		// Scrolled by a focus moving into it, which a finger can't scroll back.
		const clipped = part(sheet, 'hidden', 50);
		expect(scrolledToTop(part(clipped), sheet, styleOf)).toBe(true);
	});

	it('takes a rounding, or Safari’s bounce over the top, for the top', () => {
		expect(scrolledToTop(part(null, 'auto', 0.5), part(null), styleOf)).toBe(true);
		const bouncing = part(null, 'auto', -30);
		expect(scrolledToTop(bouncing, bouncing, styleOf)).toBe(true);
	});
});
