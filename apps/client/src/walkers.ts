// The plaza's walkers: how many local walkers its build setting asks the plaza for.

/** More than a plaza ever holds: past it, a typo would only slow the test down. */
export const MAX_WALKERS = 60;

/**
 * The walkers a build setting asks for: a whole number from 0 to MAX_WALKERS, and none when it's
 * empty, missing or not a number.
 */
export function walkerCount(setting: string | undefined): number {
	const count = Number.parseInt(setting ?? '', 10);
	return Number.isFinite(count) ? Math.min(MAX_WALKERS, Math.max(0, count)) : 0;
}
