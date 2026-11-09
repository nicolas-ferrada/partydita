import { describe, expect, it } from 'vitest';
import { compactOf, discSize, DUEL_GAP, halfLabel, wordsSize } from './duel';
import { kit } from './fixtures';

describe('the duel’s halves', () => {
	it('are compact where one over the other leaves each lower than 170 px', () => {
		expect(compactOf(170 * 2 + DUEL_GAP, false)).toBe(false);
		expect(compactOf(170 * 2 + DUEL_GAP - 1, false)).toBe(true);
		// 390×844 with the band, and 360×640 under the strip.
		expect(compactOf(600, false)).toBe(false);
		expect(compactOf(220, false)).toBe(true);
	});

	it('are compact side by side where the duel is lower than 170 px', () => {
		expect(compactOf(170, true)).toBe(false);
		expect(compactOf(169, true)).toBe(true);
		// A phone turned sideways under the strip.
		expect(compactOf(125, true)).toBe(true);
	});

	it('are full before the duel is measured, or while it isn’t laid out', () => {
		expect(compactOf(undefined, false)).toBe(false);
		expect(compactOf(0, true)).toBe(false);
	});
});

describe('the disc between the halves', () => {
	it('is as big as the production client’s: 68 px, 92 side by side, 44 compact', () => {
		expect(discSize(false, false)).toBe(68);
		expect(discSize(true, false)).toBe(92);
		expect(discSize(false, true)).toBe(44);
		expect(discSize(true, true)).toBe(44);
	});
});

describe('a half’s words', () => {
	const full = { compact: false, revealed: false, room: 300 };

	it('are 26 px, 34 side by side, as the production client’s', () => {
		expect(wordsSize({ ...full, sideBySide: false })).toBe(26);
		expect(wordsSize({ ...full, sideBySide: true })).toBe(34);
	});

	it('are smaller under what leads them at the reveal', () => {
		expect(wordsSize({ ...full, sideBySide: false, revealed: true })).toBeCloseTo(18.72);
		expect(wordsSize({ ...full, sideBySide: true, revealed: true })).toBeCloseTo(24.48);
	});

	it('are a fifth smaller on a compact half, and no bigger than 22 px where it has little room', () => {
		const compact = { ...full, compact: true };
		expect(wordsSize({ ...compact, sideBySide: false })).toBeCloseTo(20.8);
		expect(wordsSize({ ...compact, sideBySide: true })).toBeCloseTo(27.2);
		expect(wordsSize({ ...compact, sideBySide: true, room: 89 })).toBe(22);
		expect(wordsSize({ ...compact, sideBySide: true, room: 90 })).toBeCloseTo(27.2);
		expect(wordsSize({ ...compact, sideBySide: false, room: 60 })).toBeCloseTo(20.8);
		expect(wordsSize({ ...compact, sideBySide: true, room: undefined })).toBeCloseTo(27.2);
	});

	it('are 20 px on a compact half at the reveal', () => {
		const compact = { ...full, compact: true, revealed: true };
		expect(wordsSize({ ...compact, sideBySide: false })).toBe(20);
		expect(wordsSize({ ...compact, sideBySide: true, room: 60 })).toBe(20);
	});
});

describe('what a screen reader says of a half', () => {
	it('says its letter and its words, then what else stands', () => {
		expect(halfLabel(kit, 0, 'Pizza forever')).toBe(
			kit('kit.option', { letter: 'A', text: 'Pizza forever' }),
		);
		expect(halfLabel(kit, 1, 'Tacos forever', 'Your pick')).toBe(
			`${kit('kit.option', { letter: 'B', text: 'Tacos forever' })}. Your pick`,
		);
	});
});
