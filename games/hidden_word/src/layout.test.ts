import { describe, expect, it } from 'vitest';
import { layoutOf } from './layout';

describe('the turn’s layout', () => {
	it('is the production client’s on a tall place, as a phone in portrait with the band', () => {
		expect(layoutOf({ width: 390, height: 744 }, true)).toEqual({ short: false, side: false });
		expect(layoutOf({ width: 560, height: 782 }, true)).toEqual({ short: false, side: false });
	});

	it('is short on a place lower than the production client’s short screen', () => {
		expect(layoutOf({ width: 390, height: 531 }, true)).toEqual({ short: true, side: false });
		expect(layoutOf({ width: 360, height: 540 }, true)).toEqual({ short: true, side: false });
		expect(layoutOf({ width: 390, height: 643 }, true).short).toBe(true);
		expect(layoutOf({ width: 390, height: 644 }, true).short).toBe(false);
	});

	it('puts the keys beside the rest on a low place much wider than tall', () => {
		expect(layoutOf({ width: 844, height: 290 }, true)).toEqual({ short: true, side: true });
		expect(layoutOf({ width: 1024, height: 478 }, true).side).toBe(true);
		// A phone upright under the strip leaves a place about as wide as tall: the keys stay under.
		expect(layoutOf({ width: 360, height: 336 }, true).side).toBe(false);
		expect(layoutOf({ width: 375, height: 355 }, true).side).toBe(false);
	});

	it('keeps the column where there are no keys, and before the place is measured', () => {
		expect(layoutOf({ width: 844, height: 290 }, false)).toEqual({ short: true, side: false });
		expect(layoutOf({ width: undefined, height: undefined }, true)).toEqual({
			short: false,
			side: false,
		});
	});
});
