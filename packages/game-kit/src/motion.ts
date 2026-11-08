// How game-kit's pieces move, as the production client's games do: nothing waits for a movement,
// every control works from the first frame, and with less motion asked for, nothing moves. Its
// curves, as CSS writes them and as a tween reads them.

/** The curves, as CSS writes them. */
export const EASE = {
	outCubic: 'cubic-bezier(0.215, 0.61, 0.355, 1)',
	outBack: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
	inOutCubic: 'cubic-bezier(0.645, 0.045, 0.355, 1)',
	out: 'cubic-bezier(0, 0, 0.58, 1)',
} as const;

/** Fast at first, settling at the end, as `EASE.outCubic`, for a tween. */
export function easeOutCubic(t: number): number {
	const left = 1 - Math.min(1, Math.max(0, t));
	return 1 - left * left * left;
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
