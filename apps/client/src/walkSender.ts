// The player's walks out to the room, never more often than the room takes them: a walk that comes
// too soon waits, and a later one replaces it meanwhile, so the latest always goes out, and nothing
// goes out that wasn't told, so nothing does while the player stands still.
import type { Timers } from '@partydita/core';
import { WALK_INTERVAL_MS, type Walk } from '@partydita/protocol';

export interface WalkSender {
	/** The player's walk now: it goes out as soon as it may, unless a later one comes first. */
	tell(walk: Walk): void;
	/** The latest walk told goes out once more, as soon as it may: the room forgot it. */
	again(): void;
	/** Forgets the walk told, which then goes out no more, not even again. */
	forget(): void;
}

export interface WalkSenderOptions {
	/** Sends a walk to the room, and says whether it went: not while the player isn't in. */
	readonly send: (walk: Walk) => boolean;
	readonly timers: Timers;
	/** A clock in milliseconds that never goes back, such as `performance.now()`. */
	readonly now: () => number;
}

export function createWalkSender({ send, timers, now }: WalkSenderOptions): WalkSender {
	let latest: Walk | undefined;
	// Whether the latest hasn't gone out yet.
	let waiting = false;
	let sentAt = -Infinity;
	let timer: number | undefined;

	const flush = (): void => {
		if (!waiting || latest === undefined || timer !== undefined) return;
		const wait = sentAt + WALK_INTERVAL_MS - now();
		if (wait > 0) {
			timer = timers.setTimeout(() => {
				timer = undefined;
				flush();
			}, wait);
			return;
		}
		waiting = false;
		// One that didn't go, as outside the room, is dropped: after the next `welcome`, the room
		// gets the latest again.
		if (send(latest)) sentAt = now();
	};

	return {
		tell(walk) {
			latest = walk;
			waiting = true;
			flush();
		},
		again() {
			waiting = true;
			flush();
		},
		forget() {
			latest = undefined;
			waiting = false;
			if (timer !== undefined) timers.clearTimeout(timer);
			timer = undefined;
		},
	};
}
