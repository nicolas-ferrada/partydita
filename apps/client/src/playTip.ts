// The first-time tip over Play, which says it sits the player at the table: it shows until the
// player first sits at a table on this device, however they sit, and never again there. A device
// that can't remember it shows it until the player sits, for as long as the page.
import type { Platform } from '@partydita/core';
import type { Views } from './views';

const KEY = 'playTip';
const SEEN = 'seen';

export interface PlayTip {
	/** A store's subscribe: calls `run` with whether the tip shows, now and on every change. */
	subscribe(run: (shows: boolean) => void): () => void;
	readonly shows: boolean;
}

/** The tip, as the device remembers it, which goes for good as `views` first sit the player. */
export function createPlayTip(
	storage: Platform['storage'],
	views: Pick<Views, 'subscribe'>,
): PlayTip {
	let shows = !(storage.available && storage.get(KEY) === SEEN);
	const runs = new Set<(shows: boolean) => void>();
	views.subscribe(({ view }) => {
		if (!shows || view.kind !== 'table') return;
		shows = false;
		if (storage.available) storage.set(KEY, SEEN);
		for (const run of [...runs]) run(shows);
	});
	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: boolean): void => run(value);
			runs.add(entry);
			entry(shows);
			return () => {
				runs.delete(entry);
			};
		},
		get shows() {
			return shows;
		},
	};
}
