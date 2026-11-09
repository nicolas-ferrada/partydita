// The draw's wheel, as the production client spins it: a highlight runs through the players'
// categories, slower and slower, and its last step lands on the one the server drew. It holds still
// on it, at once, where it can't spin: with fewer than two to run through, with too little of the
// phase left for the whole spin and a moment on where it lands, as on a screen that comes in late, or
// with less motion asked for. What's left of the phase is read off its deadline.
import { msLeft } from '@partydita/game-kit';

/** The pause before each of the spin's steps, in milliseconds, slower and slower, as the production client's. */
export const WHEEL_PAUSES_MS = [
	60, 60, 60, 70, 70, 80, 90, 100, 120, 140, 170, 210, 260, 320, 400,
] as const;

/** The whole spin, in milliseconds. */
export const WHEEL_SPIN_MS = WHEEL_PAUSES_MS.reduce((sum: number, pause) => sum + pause, 0);

/** How long where it lands shows, at least, before the phase moves on, for the wheel to spin. */
export const WHEEL_LANDED_MS = 800;

/** A draw's wheel, decided as its screen opens. */
export interface Wheel {
	/** The drawn one's place among the candidates, or null when it isn't one of them. */
	readonly landing: number | null;
	/** Whether it spins to it, or holds still on it. */
	readonly spins: boolean;
}

export function wheelOf({
	candidates,
	drawn,
	deadline,
	now,
	still = false,
}: {
	readonly candidates: readonly { readonly id: string }[];
	/** The id of the one the server drew. */
	readonly drawn: string;
	/** When the draw ends, on the server's clock, or null. */
	readonly deadline: number | null;
	/** The server's time now, or null before it's known. */
	readonly now: number | null;
	/** The player asks for less motion. */
	readonly still?: boolean;
}): Wheel {
	const at = candidates.findIndex((candidate) => candidate.id === drawn);
	const landing = at === -1 ? null : at;
	const left = msLeft(deadline, now);
	const spins =
		!still &&
		landing !== null &&
		candidates.length >= 2 &&
		left !== null &&
		left >= WHEEL_SPIN_MS + WHEEL_LANDED_MS;
	return { landing, spins };
}

/**
 * Which of the `count` candidates the highlight is on `step` steps into the spin, from where it
 * starts (0) to where it lands (one step per pause), or null when it lands on none. One that holds
 * still is on where it lands.
 */
export function highlightAt(wheel: Wheel, count: number, step: number): number | null {
	if (wheel.landing === null) return null;
	if (!wheel.spins) return wheel.landing;
	const back = WHEEL_PAUSES_MS.length - Math.min(step, WHEEL_PAUSES_MS.length);
	return (((wheel.landing - back) % count) + count) % count;
}

/** Whether the wheel has landed `step` steps into its spin: one that holds still, at once. */
export function landedAt(wheel: Wheel, step: number): boolean {
	return !wheel.spins || step >= WHEEL_PAUSES_MS.length;
}
