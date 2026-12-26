import { describe, expect, it } from 'vitest';
import { lowAndWide } from './place';

describe('lowAndWide', () => {
	it('is a phone’s place turned sideways', () => {
		expect(lowAndWide({ width: 656, height: 309 })).toBe(true);
		expect(lowAndWide({ width: 667, height: 331 })).toBe(true);
		expect(lowAndWide({ width: 844, height: 290 })).toBe(true);
	});

	it('is not one held upright, nor a place about as wide as tall under the strip', () => {
		expect(lowAndWide({ width: 348, height: 560 })).toBe(false);
		expect(lowAndWide({ width: 360, height: 336 })).toBe(false);
	});

	it('is not a computer’s place, nor one not measured yet', () => {
		expect(lowAndWide({ width: 900, height: 600 })).toBe(false);
		expect(lowAndWide({ width: undefined, height: 309 })).toBe(false);
		expect(lowAndWide({ width: 656, height: undefined })).toBe(false);
	});
});
