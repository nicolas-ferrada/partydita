// A moment on the server's clock, as a screen meets it: a read of the clock aimed at the moment
// itself, rather than at a countdown's next read a fraction of a second later, for what shows from
// that moment on and counts how soon the player acts on it, as a question's options opening or a
// hand turning face up. A read that finds the clock still short of it, as one a new estimate moved
// back, aims again; one moved forward has it at the countdown's next read.
import type { ServerClock, Timers } from '@partydita/core';
import { READ_EVERY_MS } from './serverNow.svelte';

/** How far past the moment the read is aimed, so that a timer a little early still finds it. */
const PAST_MS = 20;

/**
 * How long to wait before reading the clock again for the moment `at`, with the server's clock at
 * `now`: until a little past it, or null once it has come. Before the clock is known, a
 * countdown's read away, to look again.
 */
export function momentIn(at: number, now: number | null): number | null {
	if (now === null) return READ_EVERY_MS;
	return now >= at ? null : at - now + PAST_MS;
}

/**
 * Calls `read` as the server's clock, by `clock`, reaches `at`, so that the screen reads the clock
 * again then, and again whenever the clock still says it's short of it, until it's there. Once a
 * read found it there, it's done: a screen whose clock went back before the moment again aims anew.
 * Returns what stops it, as what waits on the moment goes.
 */
export function readAt(
	clock: ServerClock,
	at: number,
	read: () => void,
	timers: Timers,
): () => void {
	let timer: number | undefined;
	const aim = (): void => {
		const wait = momentIn(at, clock.now());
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
