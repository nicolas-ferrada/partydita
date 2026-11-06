// The frame cap: the screen's refresh rate, measured from the intervals between refreshes, and the
// pace that draws only every n-th refresh, so a capped plaza's frames stay evenly spaced.
import type { Device } from '@partydita/core';
import type { Pace } from './loop';

/** What a capped plaza aims for, in frames per second: a strip never looks frozen at these. */
export const CAP_FPS = { mobile: 30, desktop: 60 } as const satisfies Record<Device, number>;

/** A longer interval, in milliseconds, is a pause or a stall rather than the screen's refresh. */
const LONGEST_INTERVAL = 100;
/** How many recent intervals the rate is measured from: about two seconds at 60 Hz. */
const SAMPLES = 120;
/** With fewer intervals than this, the screen is taken to refresh at the commonest rate. */
const FEWEST_SAMPLES = 10;
const COMMON_HZ = 60;
/**
 * Two rates this close to the target, in frames per second, are a tie. A measured rate wobbles
 * around the screen's, and without it a 144 Hz screen would flip between 72 and 48 fps.
 */
const TIE = 1;
/** The most refreshes a capped plaza takes per frame. */
const MAX_DIVISOR = 8;

/**
 * The refresh rate, in Hz, that `intervals` between refreshes (in milliseconds) show: their median,
 * which a dropped frame doesn't move.
 */
export function refreshRate(intervals: ArrayLike<number>): number {
	if (intervals.length < FEWEST_SAMPLES) return COMMON_HZ;
	const sorted = Float64Array.from(intervals).sort();
	const middle = sorted.length >> 1;
	const median =
		sorted.length % 2 === 1
			? (sorted[middle] ?? 0)
			: ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
	return median > 0 ? 1000 / median : COMMON_HZ;
}

/**
 * How many refreshes a capped plaza takes per frame on a screen of `hz`: the whole number that
 * brings the rate closest to `target` frames per second, ties going to the higher rate.
 */
export function capDivisor(hz: number, target: number): number {
	let best = 1;
	for (let n = 2; n <= MAX_DIVISOR; n++) {
		if (Math.abs(hz / n - target) < Math.abs(hz / best - target) - TIE) best = n;
	}
	return best;
}

/** A pace that measures every refresh and, while capped, draws on every n-th one only. */
export interface Pacer extends Pace {
	/** The screen's refresh rate as measured, in Hz. */
	readonly refreshRate: number;
}

/**
 * The pace of a plaza that aims for `target` frames per second while `capped` says so, and draws
 * on every refresh otherwise.
 */
export function createPacer(target: number, capped: () => boolean): Pacer {
	// The latest intervals, kept in a ring so that measuring allocates nothing.
	const intervals = new Float64Array(SAMPLES);
	let count = 0;
	let next = 0;
	let last: number | undefined;
	// The refreshes still to let go by before the next frame.
	let wait = 0;
	const recent = (): Float64Array => intervals.subarray(0, count);
	return {
		due(now) {
			const interval = last === undefined ? 0 : now - last;
			last = now;
			if (interval > 0 && interval <= LONGEST_INTERVAL) {
				intervals[next] = interval;
				next = (next + 1) % SAMPLES;
				count = Math.min(SAMPLES, count + 1);
			}
			if (!capped()) {
				wait = 0;
				return true;
			}
			if (wait > 0) {
				wait--;
				return false;
			}
			// Measured again on every frame drawn: a few times a second is plenty.
			wait = capDivisor(refreshRate(recent()), target) - 1;
			return true;
		},
		pause() {
			last = undefined;
		},
		get refreshRate() {
			return refreshRate(recent());
		},
	};
}
