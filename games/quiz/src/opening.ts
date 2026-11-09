// When a question's options open, on the server's clock: a read of the clock aimed at the opening
// itself, rather than at a countdown's next read a fraction of a second later, since answers score
// by how soon they come. A read that finds the clock still short of it, as one a new estimate
// moved back, aims again; one moved forward opens them at the countdown's next read.
import { READ_EVERY_MS, type ServerClock, type Timers } from '@partydita/game-kit';

/** How far past the opening the read is aimed, so that a timer a little early still finds it open. */
const PAST_MS = 20;

/**
 * How long to wait before reading the clock again for options that open at `opensAt`, with the
 * server's clock at `now`: until a moment past the opening, or null once they're open. Before the
 * clock is known, a countdown's read away, to look again.
 */
export function openingIn(opensAt: number, now: number | null): number | null {
	if (now === null) return READ_EVERY_MS;
	return now >= opensAt ? null : opensAt - now + PAST_MS;
}

/**
 * Calls `read` as the options that open at `opensAt` open, by `clock`, so that the screen reads the
 * clock again then, and again whenever the clock still says they're closed, until they're open.
 * Returns what stops it, as the question goes.
 */
export function whenOpen(
	clock: ServerClock,
	opensAt: number,
	read: () => void,
	timers: Timers,
): () => void {
	let timer: number | undefined;
	const aim = (): void => {
		const wait = openingIn(opensAt, clock.now());
		timer =
			wait === null
				? undefined
				: timers.setTimeout(() => {
						read();
						aim();
					}, wait);
	};
	aim();
	return () => {
		if (timer !== undefined) timers.clearTimeout(timer);
	};
}
