import { describe, expect, it } from 'vitest';
import { layoutOf } from './layout';

const TALL = { sideBySide: false, low: false, tight: false };

describe('the duel’s layout', () => {
	it('stacks the options on a phone in portrait, with the band', () => {
		expect(layoutOf({ width: 390, height: 744 })).toEqual(TALL);
		expect(layoutOf({ width: 360, height: 540 })).toEqual(TALL);
	});

	it('puts the options side by side from 600 px of the game’s own place', () => {
		expect(layoutOf({ width: 599, height: 670 }).sideBySide).toBe(false);
		expect(layoutOf({ width: 600, height: 670 }).sideBySide).toBe(true);
		// A computer at 1280×720, centered over the plaza, as the production client's Discord does.
		expect(layoutOf({ width: 648, height: 670 })).toEqual({ ...TALL, sideBySide: true });
		expect(layoutOf({ width: 1109, height: 951 })).toEqual({ ...TALL, sideBySide: true });
	});

	it('puts them side by side, narrower, where the place is twice as wide as tall', () => {
		expect(layoutOf({ width: 500, height: 250 }).sideBySide).toBe(true);
		expect(layoutOf({ width: 499, height: 250 }).sideBySide).toBe(false);
		// A phone turned sideways, under the strip.
		expect(layoutOf({ width: 844, height: 213 }).sideBySide).toBe(true);
	});

	it('is low under 480 px tall, as the production client’s low screen', () => {
		expect(layoutOf({ width: 390, height: 479 })).toEqual({ ...TALL, low: true });
		expect(layoutOf({ width: 390, height: 480 })).toEqual(TALL);
	});

	it('is tight, and low, under 360 px tall, as the production client’s tight screen', () => {
		expect(layoutOf({ width: 360, height: 359 })).toEqual({ ...TALL, low: true, tight: true });
		expect(layoutOf({ width: 360, height: 360 })).toEqual({ ...TALL, low: true });
		// A small phone under the strip, and a phone turned sideways with the band.
		expect(layoutOf({ width: 360, height: 336 })).toEqual({ ...TALL, low: true, tight: true });
		expect(layoutOf({ width: 844, height: 290 })).toEqual({
			sideBySide: true,
			low: true,
			tight: true,
		});
	});

	it('is the tall one before the place is measured, or while it isn’t laid out', () => {
		expect(layoutOf({ width: undefined, height: undefined })).toEqual(TALL);
		expect(layoutOf({ width: 0, height: 0 })).toEqual(TALL);
	});
});
