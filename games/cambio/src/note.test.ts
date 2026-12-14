import { describe, expect, it } from 'vitest';
import { noteRateOf } from './note';

describe('a perfect’s note', () => {
	it('plays at its own pitch the first time, and higher with each in a row', () => {
		expect(noteRateOf(1)).toBe(1);
		for (let streak = 2; streak <= 8; streak += 1) {
			expect(noteRateOf(streak)).toBeGreaterThan(noteRateOf(streak - 1));
		}
	});

	it('climbs the major scale up to its octave, where it stays', () => {
		expect(noteRateOf(2)).toBeCloseTo(2 ** (2 / 12));
		expect(noteRateOf(3)).toBeCloseTo(2 ** (4 / 12));
		expect(noteRateOf(8)).toBe(2);
		expect(noteRateOf(20)).toBe(2);
		expect(noteRateOf(0)).toBe(1);
	});
});
