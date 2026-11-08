import { describe, expect, it } from 'vitest';
import { COUNT_MS, countAt, easeOutCubic } from './motion';

describe('countAt', () => {
	it('counts from one total to the next, fast at first, in whole numbers', () => {
		expect(countAt(2, 5, 0)).toBe(2);
		expect(countAt(2, 5, COUNT_MS / 2)).toBe(Math.round(2 + 3 * easeOutCubic(0.5)));
		expect(countAt(2, 5, COUNT_MS)).toBe(5);
		expect(countAt(2, 5, COUNT_MS * 3)).toBe(5);
	});

	it('counts down as well, and stays on a total that doesn’t change', () => {
		expect(countAt(5, 2, COUNT_MS)).toBe(2);
		expect(countAt(4, 4, COUNT_MS / 3)).toBe(4);
	});
});

describe('easeOutCubic', () => {
	it('goes from 0 to 1, past half by the middle, and holds outside', () => {
		expect(easeOutCubic(0)).toBe(0);
		expect(easeOutCubic(1)).toBe(1);
		expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
		expect(easeOutCubic(-1)).toBe(0);
		expect(easeOutCubic(2)).toBe(1);
	});
});
