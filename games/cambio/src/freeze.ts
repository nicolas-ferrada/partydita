// The change's instant of stillness: as a microgame's play ends and its payoff starts, the stage
// holds still for a moment while each face is paid its points, never longer than half the payoff,
// whose length is the schedule's, so that what ended still shows moving before the next order. It
// holds nothing with less motion asked for, which the stage's style sees to.

/** How long the stage holds still at most, in milliseconds. */
export const FREEZE_MS = 150;

/** How long the stage holds still at the start of a payoff of `payoffMs` milliseconds. */
export function freezeMsOf(payoffMs: number): number {
	return Math.min(FREEZE_MS, payoffMs / 2);
}

/**
 * Whether the stage holds still at `now`, on the server's clock, for a play that ended at `change`,
 * its payoff lasting `payoffMs`.
 */
export function frozenAt(change: number, payoffMs: number, now: number): boolean {
	return now >= change && now < change + freezeMsOf(payoffMs);
}
