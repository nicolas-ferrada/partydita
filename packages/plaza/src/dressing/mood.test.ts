import { describe, expect, it } from 'vitest';
import { PLAIN, type Mood } from './dressing';
import { easeMood, sameMood } from './mood';

const DUSK: Mood = { light: 0.5, night: 0.8 };

/** The mood after `seconds` of frames 1/30 s long, from `from` toward `to`. */
function after(seconds: number, from: Mood, to: Mood): Mood {
	let mood = from;
	for (let t = 0; t < seconds; t += 1 / 30) mood = easeMood(mood, to, 1 / 30, false);
	return mood;
}

describe('easeMood', () => {
	it('moves part of the way on each frame, never past where it goes', () => {
		const next = easeMood(PLAIN, DUSK, 1 / 30, false);
		expect(next.light).toBeLessThan(1);
		expect(next.light).toBeGreaterThan(DUSK.light);
		expect(next.night).toBeGreaterThan(0);
		expect(next.night).toBeLessThan(DUSK.night);
	});

	it('is there within a second, either way', () => {
		expect(after(1, PLAIN, DUSK)).toEqual(DUSK);
		expect(after(1, DUSK, PLAIN)).toEqual(PLAIN);
	});

	it('eases rather than jumps: a tenth of a second in, it has gone less than half the way', () => {
		const early = after(0.1, PLAIN, DUSK);
		expect(early.light).toBeGreaterThan(0.7);
	});

	it('goes there at once with less motion', () => {
		expect(easeMood(PLAIN, DUSK, 1 / 30, true)).toBe(DUSK);
	});

	it('stays where it is once there', () => {
		expect(easeMood(DUSK, DUSK, 1 / 30, false)).toEqual(DUSK);
	});
});

describe('sameMood', () => {
	it('tells two moods apart by their light and their night', () => {
		expect(sameMood(PLAIN, { light: 1, night: 0 })).toBe(true);
		expect(sameMood(PLAIN, DUSK)).toBe(false);
		expect(sameMood(DUSK, { light: 0.5, night: 0.7 })).toBe(false);
	});
});
