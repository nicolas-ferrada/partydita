// Whether the quiet note that the room is reconnecting shows: only once the stay's connection has
// been opening its room again for longer than a grace, so that a quick reconnect, as most drops
// heal, shows nothing. It goes as the room welcomes the player back, or the stay is over.
import type { Timers } from '@partydita/core';
import { followStay } from './followStay';
import type { Rooms } from './rooms';

/**
 * How long the stay may open its room again before the note says so: long enough for the first
 * few tries of the reconnection's backoff, as when every room reconnects at once after the server
 * deploys.
 */
export const RECONNECTING_GRACE_MS = 3_000;

export interface ReconnectingNote {
	/** A store's subscribe: calls `run` with whether the note shows, now and on every change. */
	subscribe(run: (shown: boolean) => void): () => void;
	readonly shown: boolean;
}

export interface ReconnectingNoteOptions {
	/** The stay the player is in, if any. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	readonly timers: Timers;
}

/** For as long as the page lives. */
export function createReconnectingNote({
	rooms,
	timers,
}: ReconnectingNoteOptions): ReconnectingNote {
	let shown = false;
	let timer: number | undefined;
	const runs = new Set<(shown: boolean) => void>();

	const set = (next: boolean): void => {
		if (next === shown) return;
		shown = next;
		for (const run of [...runs]) run(shown);
	};

	followStay(rooms, (state) => {
		if (state?.phase === 'reconnecting') {
			if (timer === undefined && !shown) {
				timer = timers.setTimeout(() => {
					timer = undefined;
					set(true);
				}, RECONNECTING_GRACE_MS);
			}
			return;
		}
		if (timer !== undefined) timers.clearTimeout(timer);
		timer = undefined;
		set(false);
	});

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: boolean): void => run(value);
			runs.add(entry);
			entry(shown);
			return () => {
				runs.delete(entry);
			};
		},
		get shown() {
			return shown;
		},
	};
}
