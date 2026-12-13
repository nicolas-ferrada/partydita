// A countdown on the server's clock, as a phase's, or a public room's to its start. It only shows the
// time: the server closes the phase, or starts the game.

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

/** Whole seconds as minutes and seconds, "0:42", as a big countdown shows them. */
export function minutesAndSeconds(seconds: number): string {
	const whole = Math.max(0, Math.floor(seconds));
	return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** A figure space: as wide as a digit, where the digits are drawn at one width (`tabular-nums`). */
const FIGURE_SPACE = ' ';

/**
 * Whole seconds as a countdown in a line of words writes them, padded at their start to `digits`
 * with figure spaces: drawn with digits of one width, the line keeps its width, and so its wrapping,
 * as it goes from 10 to 9.
 */
export function steadySeconds(seconds: number, digits = 2): string {
	return String(Math.max(0, Math.floor(seconds))).padStart(digits, FIGURE_SPACE);
}
