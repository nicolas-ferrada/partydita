// A phase's countdown, on the server's clock. It only shows the time: the server closes the phase.

/**
 * Whole seconds left until `deadline`, rounded up, and 0 once it passed. Null without a deadline,
 * or before the server's clock is known.
 */
export function secondsLeft(deadline: number | null, now: number | null): number | null {
	if (deadline === null || now === null) return null;
	return Math.max(0, Math.ceil((deadline - now) / 1000));
}

/** Milliseconds left until `deadline`, or null without one or without the server's clock. */
export function msLeft(deadline: number | null, now: number | null): number | null {
	return deadline === null || now === null ? null : deadline - now;
}
