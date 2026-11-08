// The server's time as a countdown on screen reads it: a few times a second, and only while
// something on screen reads it, so that a countdown that's gone stops asking.
import type { ServerClock } from '@partydita/core';
import { createSubscriber } from 'svelte/reactivity';

/** How often a countdown reads the clock again: often enough that each second shows on time. */
export const READ_EVERY_MS = 250;

/** The server's time, which an effect or a template reading `now` follows. */
export interface ServerNow {
	/** The server's time now, in milliseconds, or null before the clock is known. */
	readonly now: number | null;
}

export function serverNow(clock: ServerClock): ServerNow {
	const subscribe = createSubscriber((update) => {
		const timer = setInterval(update, READ_EVERY_MS);
		return () => clearInterval(timer);
	});
	return {
		get now() {
			subscribe();
			return clock.now();
		},
	};
}
