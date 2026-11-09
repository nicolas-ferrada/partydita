import { describe, expect, it } from 'vitest';
import { fitScale } from './fit';

describe('fitScale', () => {
	it('keeps words that fit their room at their size', () => {
		expect(fitScale(80, 120)).toBe(1);
		expect(fitScale(120, 120)).toBe(1);
	});

	it('shrinks words wider than their room until they fit it', () => {
		expect(fitScale(200, 150)).toBe(0.75);
		expect(fitScale(200, 150) * 200).toBeLessThanOrEqual(150);
	});

	it('leaves words as they are until both are laid out', () => {
		expect(fitScale(200, 0)).toBe(1);
		expect(fitScale(0, 150)).toBe(1);
		expect(fitScale(200, -12)).toBe(1);
	});
});
