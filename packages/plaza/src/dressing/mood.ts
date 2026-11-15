// The plaza's mood on its way to the one a dressing asks for: it eases there over about half a
// second, so that the plaza dims or brightens as the table changes rather than at once.
import type { Mood } from './dressing';

/**
 * How quickly the mood closes on where it goes, per second: 63% of the way in a sixth of a second,
 * and all but 1% of it in about 0.8 s.
 */
const RATE = 6;

/** Closer than this, it's there. */
const NEAR = 0.002;

/** `from` eased `dt` seconds on toward `to`: there at once with less motion. */
export function easeMood(from: Mood, to: Mood, dt: number, reducedMotion: boolean): Mood {
	if (reducedMotion) return to;
	const k = 1 - Math.exp(-RATE * dt);
	const step = (a: number, b: number): number => (Math.abs(b - a) < NEAR ? b : a + (b - a) * k);
	return { light: step(from.light, to.light), night: step(from.night, to.night) };
}

/** Whether two moods are the same. */
export const sameMood = (a: Mood, b: Mood): boolean => a.light === b.light && a.night === b.night;
