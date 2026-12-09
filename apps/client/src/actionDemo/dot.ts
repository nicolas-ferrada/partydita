// The demo's dot, as its play moves it a step at a time: it grows while the one button is held, up
// to its whole size, and shrinks back once it's let go, quicker.

/** How much of its growth the dot gains in a step while held: a second, at 60 a second, to all of it. */
export const GROW_STEP = 1 / 60;

/** How much it loses in a step once let go: a third of a second from all of it to none. */
export const SHRINK_STEP = 1 / 20;

/** The dot's growth, from 0 to 1, a step after `growth`, held or not. */
export function dotAfter(growth: number, held: boolean): number {
	return held ? Math.min(1, growth + GROW_STEP) : Math.max(0, growth - SHRINK_STEP);
}
