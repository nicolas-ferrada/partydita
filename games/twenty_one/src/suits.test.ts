// The suits as 21 draws them: shapes on a square one unit across, never a font's symbol, red for
// hearts and diamonds and ink for spades and clubs.
import { TWENTY_ONE_SUITS } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { SUIT_SHAPES, suitColor } from './suits';

/** Every number a shape's path holds. */
const numbersIn = (path: string): number[] =>
	(path.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).map(Number);

describe('the suits', () => {
	it('draws every suit as a shape of its own', () => {
		expect(Object.keys(SUIT_SHAPES).sort()).toEqual([...TWENTY_ONE_SUITS].sort());
		expect(new Set(Object.values(SUIT_SHAPES)).size).toBe(TWENTY_ONE_SUITS.length);
	});

	it('draws each with a path’s moves, lines, curves and arcs alone, which load nothing', () => {
		for (const suit of TWENTY_ONE_SUITS) {
			expect(SUIT_SHAPES[suit], suit).toMatch(/^M[\d\s.,MLCAZa-]+Z$/);
		}
	});

	it('keeps each within its square, one unit across', () => {
		for (const suit of ['S', 'H', 'D'] as const) {
			for (const number of numbersIn(SUIT_SHAPES[suit])) {
				expect(number, suit).toBeGreaterThanOrEqual(0);
				expect(number, suit).toBeLessThanOrEqual(1);
			}
		}
	});

	it('draws the clubs’ three leaves and stem as the production client does', () => {
		const clubs = SUIT_SHAPES.C;
		// Each leaf a circle of radius .21, by two half turns from its left to its right and back.
		for (const [x, y] of [
			[0.29, 0.28],
			[0.06, 0.58],
			[0.52, 0.58],
		] as const) {
			expect(clubs).toContain(`M${String(x).slice(1)} ${String(y).slice(1)}a.21 .21 0 1 0 .42 0`);
		}
		expect(clubs).toContain('M.5 .5L.38 .97L.62 .97Z');
	});

	it('paints hearts and diamonds red, and spades and clubs in ink', () => {
		expect(suitColor('H')).toBe('red');
		expect(suitColor('D')).toBe('red');
		expect(suitColor('S')).toBe('ink');
		expect(suitColor('C')).toBe('ink');
	});
});
