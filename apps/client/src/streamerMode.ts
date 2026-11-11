// The player's streamer mode, a preference of the device rather than of a room or an account: on or
// off, remembered through the platform's storage for the next room and the next visit. Off until
// the player turns it on.
import type { Platform } from '@partydita/core';

export interface StreamerMode {
	/** A store's subscribe: calls `run` with whether it's on, now and on every change. */
	subscribe(run: (on: boolean) => void): () => void;
	/** Whether it's on now. */
	readonly on: boolean;
	/** Turns it on or off, and remembers it on the device. */
	set(on: boolean): void;
}

/** The preference that keeps it, and the value it keeps while it's on. */
export const STREAMER_MODE_KEY = 'streamerMode';
export const STREAMER_MODE_ON = 'on';
const OFF = 'off';

/** Where the device can't keep it, it lasts as long as the page, and nothing breaks. */
export function createStreamerMode(storage: Platform['storage']): StreamerMode {
	let on = storage.available && storage.get(STREAMER_MODE_KEY) === STREAMER_MODE_ON;
	const runs = new Set<(on: boolean) => void>();
	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: boolean): void => run(value);
			runs.add(entry);
			entry(on);
			return () => {
				runs.delete(entry);
			};
		},
		get on() {
			return on;
		},
		set(next) {
			if (next === on) return;
			on = next;
			if (storage.available) storage.set(STREAMER_MODE_KEY, on ? STREAMER_MODE_ON : OFF);
			for (const run of [...runs]) run(on);
		},
	};
}
