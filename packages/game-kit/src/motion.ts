// How game-kit's pieces move, as the production client's games do: nothing waits for a movement,
// every control works from the first frame, and with less motion asked for, nothing moves. Its
// curves, as CSS writes them and as a tween reads them, and its shake.

/** The curves, as CSS writes them. */
export const EASE = {
	outCubic: 'cubic-bezier(0.215, 0.61, 0.355, 1)',
	outBack: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
	inOutCubic: 'cubic-bezier(0.645, 0.045, 0.355, 1)',
	out: 'cubic-bezier(0, 0, 0.58, 1)',
	in: 'cubic-bezier(0.42, 0, 1, 1)',
} as const;

/** Fast at first, settling at the end, as `EASE.outCubic`, for a tween. */
export function easeOutCubic(t: number): number {
	const left = 1 - Math.min(1, Math.max(0, t));
	return 1 - left * left * left;
}

/**
 * The share of its place's width a beat to `to` times its size leaves free on each side, so that at
 * its peak what it holds fills its place and never goes past it, where what holds the place would
 * cut it.
 */
export function roomToPop(to: number): number {
	return (1 - 1 / to) / 2;
}

/**
 * How far a beat to `to` times its size takes what it holds past its top and past its foot at its
 * peak, from its `height`, in its own CSS pixels: the room kept over and under it, so that its peak
 * never goes past it. Rounded up to a whole pixel, so that no rounding of the page's layout takes the
 * peak past the room.
 */
export function popGrowth(height: number, to: number): number {
	// A hair under, so that a product that floats a hair over a whole pixel, as 100 × 0.1 does, isn't
	// taken one further.
	return Math.max(0, Math.ceil((height * (to - 1)) / 2 - 1e-9));
}

/** How long a number takes to count to its new value, in milliseconds. */
export const COUNT_MS = 700;

/**
 * The number a count from `from` to `to` shows `elapsed` milliseconds in: whole, and `to` once
 * it's over.
 */
export function countAt(from: number, to: number, elapsed: number): number {
	return Math.round(from + (to - from) * easeOutCubic(elapsed / COUNT_MS));
}

/**
 * How long each row of a game's end waits after the one before it to come in, in milliseconds, as
 * the production client's night's table.
 */
export const ROW_DELAY_MS = 60;

/** How long a shake takes, in milliseconds. */
export const SHAKE_MS = 450;

/** How far a shake's first swing goes, in CSS pixels. */
const SHAKE_PX = 8;

/** How many steps a shake's keyframes take, each shorter than a frame at 60 a second. */
const SHAKE_STEPS = 36;

/**
 * Where a shake is, `t` of the way through it, from 0 to 1, in CSS pixels to the right: three
 * swings each way, the first to the right, dying down as it goes, as the production client's.
 */
export function shakeAt(t: number): number {
	return Math.sin(t * Math.PI * 6) * SHAKE_PX * (1 - t);
}

/** A shake as keyframes, evenly spaced, for an element's `animate()`: the graphics card moves it. */
export function shakeFrames(): { readonly transform: string }[] {
	return Array.from({ length: SHAKE_STEPS + 1 }, (_, step) => {
		// To the hundredth of a pixel, and never "-0".
		const x = Math.round(shakeAt(step / SHAKE_STEPS) * 100) / 100 || 0;
		return { transform: `translateX(${x}px)` };
	});
}

/**
 * Whether the player asks for less motion, as the browser says now: then nothing moves, and what
 * would come in shows in place at once. Never where there's no browser, as when drawn to HTML.
 */
export function lessMotion(): boolean {
	return (
		typeof window !== 'undefined' &&
		typeof window.matchMedia === 'function' &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches
	);
}
