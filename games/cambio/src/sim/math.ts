// Integer arithmetic for ¡Cambio!'s simulation. Every number the simulation keeps is an integer, so
// it is exact in every engine: sums, products and comparisons of integers below 2^53 are, and so is
// this one division, rounded down. Nothing here, nor anywhere in the folder, calls a trigonometric,
// exponential or root function: the language leaves their last digits to each engine.

/** a / b rounded down, for integers a and b > 0: the only division in the simulation. */
export function div(a: number, b: number): number {
	return Math.floor(a / b);
}

/** The absolute value of an integer. */
export function abs(x: number): number {
	return x < 0 ? -x : x;
}

/** [x] ticks at ×1.0 at [speed] (in tenths: 10 is ×1.0, 15 is ×1.5), rounded down. */
export function scale(x: number, speed: number): number {
	return div(x * 10, speed);
}

/** A per-tick velocity at ×1.0 at [speed]. */
export function faster(v: number, speed: number): number {
	return div(v * speed, 10);
}

/** A per-tick acceleration at ×1.0 at [speed]: it grows with the square of the speed. */
export function fasterSquared(a: number, speed: number): number {
	return div(a * speed * speed, 100);
}

/** The speed past which a good zone widens instead of its window shrinking: ×1.5. */
export const ROOMY_FROM = 15;

/**
 * A good zone's size [x] at [speed]: the same up to ×1.5, and past it in proportion to the speed, so
 * the time something moving spends in the zone never drops below ×1.5's. The fastest blocks trade
 * difficulty for speed: their windows stay 300 ms or more.
 */
export function roomy(x: number, speed: number): number {
	return speed <= ROOMY_FROM ? x : div(x * speed, ROOMY_FROM);
}
