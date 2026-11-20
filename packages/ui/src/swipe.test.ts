import { describe, expect, it } from 'vitest';
import {
	FLICK_SPEED,
	SPEED_SPAN,
	SWIPE_LEAST,
	SWIPE_SHARE,
	swipeCloses,
	swipeSpeed,
	type SwipePoint,
} from './swipe';

/** A finger going `perMs` CSS pixels a millisecond down from `y`, a point every 16 ms for `ms`. */
const steady = (perMs: number, ms: number, y = 100, from = 1000): SwipePoint[] =>
	Array.from({ length: Math.floor(ms / 16) + 1 }, (_, i) => ({
		y: y + perMs * i * 16,
		at: from + i * 16,
	}));

describe('swipeSpeed', () => {
	it('reads how fast the finger went down, and up below zero', () => {
		expect(swipeSpeed(steady(0.8, 200))).toBeCloseTo(0.8);
		expect(swipeSpeed(steady(-1.2, 200))).toBeCloseTo(-1.2);
	});

	it('reads only the last moments, so that a fast start held still before letting go flicks nothing', () => {
		const fast = steady(2, 160);
		const last = fast[fast.length - 1]!;
		const held = [...fast, { y: last.y, at: last.at + SPEED_SPAN + 50 }];
		expect(swipeSpeed(held)).toBe(0);
		// A finger that slowed down at the end goes as fast as it went at the end.
		const slowed = [...fast, ...steady(0.1, 112, last.y, last.at + 16)];
		expect(swipeSpeed(slowed)).toBeCloseTo(0.1);
	});

	it('is none without two points in its span', () => {
		expect(swipeSpeed([])).toBe(0);
		expect(swipeSpeed([{ y: 300, at: 5 }])).toBe(0);
		expect(
			swipeSpeed([
				{ y: 300, at: 5 },
				{ y: 300, at: 5 },
			]),
		).toBe(0);
	});
});

describe('swipeCloses', () => {
	const HEIGHT = 600;
	const past = HEIGHT * SWIPE_SHARE;

	it('closes past a third of the height, however slowly', () => {
		expect(SWIPE_SHARE).toBeCloseTo(1 / 3);
		expect(swipeCloses({ distance: past, height: HEIGHT, speed: 0 })).toBe(true);
		expect(swipeCloses({ distance: past + 100, height: HEIGHT, speed: 0.1 })).toBe(true);
	});

	it('springs back short of it', () => {
		expect(swipeCloses({ distance: past - 1, height: HEIGHT, speed: 0 })).toBe(false);
		expect(swipeCloses({ distance: 80, height: HEIGHT, speed: FLICK_SPEED - 0.01 })).toBe(false);
	});

	it('closes on a quick flick down, however short', () => {
		expect(swipeCloses({ distance: SWIPE_LEAST, height: HEIGHT, speed: FLICK_SPEED })).toBe(true);
		expect(swipeCloses({ distance: 40, height: HEIGHT, speed: 1.5 })).toBe(true);
	});

	it('never closes on a tap’s wobble, however quick', () => {
		expect(swipeCloses({ distance: SWIPE_LEAST - 1, height: HEIGHT, speed: 2 })).toBe(false);
		expect(swipeCloses({ distance: 0, height: 30, speed: 0 })).toBe(false);
	});

	it('springs back on a flick up as the finger lets go, however far it went', () => {
		expect(swipeCloses({ distance: past + 100, height: HEIGHT, speed: -FLICK_SPEED })).toBe(false);
		// A slow drift back up is no flick: past the share, it still closes.
		expect(swipeCloses({ distance: past + 100, height: HEIGHT, speed: -0.1 })).toBe(true);
	});
});
