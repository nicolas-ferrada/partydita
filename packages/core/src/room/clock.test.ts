import { describe, expect, it } from 'vitest';
import { median } from './clock';

describe('median', () => {
	it('takes the middle value of an odd count, whatever their order', () => {
		expect(median([40, -20, 900, 0, 10])).toBe(10);
		expect(median([7])).toBe(7);
	});

	it('takes the mean of the two middle values of an even count', () => {
		expect(median([30, 10])).toBe(20);
		expect(median([5, 900, -20, 15])).toBe(10);
	});

	it('leaves the values it was given as they were', () => {
		const values = [3, 1, 2];
		median(values);
		expect(values).toEqual([3, 1, 2]);
	});
});
