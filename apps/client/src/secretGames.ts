// The games whose secrets go into the secret card while the player's streamer mode is on, a
// preference of the device as the mode is: every game's, but those the player chose to show where
// the game always draws them. Only those are kept, so that a game that gets secrets later starts
// hidden. Remembered through the platform's storage for the next room and the next visit.
import type { Platform } from '@partydita/core';

export interface SecretGames {
	/**
	 * A store's subscribe: calls `run` with the games that show their secrets anyway, by the id the
	 * room names them by, now and on every change.
	 */
	subscribe(run: (shown: ReadonlySet<string>) => void): () => void;
	/** Whether the game `id` puts its secrets in the card while streamer mode is on. */
	hides(id: string): boolean;
	/** Says whether the game `id` puts its secrets in the card, and remembers it on the device. */
	set(id: string, hides: boolean): void;
}

const KEY = 'streamerMode.shown';
const SEPARATOR = ',';

/** Every game hides its secrets, for whoever is given no choice. */
export const EVERY_SECRET_HIDDEN: Pick<SecretGames, 'subscribe' | 'hides'> = {
	subscribe(run) {
		run(new Set());
		return () => {};
	},
	hides: () => true,
};

/** Where the device can't keep it, it lasts as long as the page, and nothing breaks. */
export function createSecretGames(storage: Platform['storage']): SecretGames {
	const saved = storage.available ? storage.get(KEY) : undefined;
	let shown: ReadonlySet<string> = new Set(
		(saved ?? '').split(SEPARATOR).filter((id) => id !== ''),
	);
	const runs = new Set<(shown: ReadonlySet<string>) => void>();
	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: ReadonlySet<string>): void => run(value);
			runs.add(entry);
			entry(shown);
			return () => {
				runs.delete(entry);
			};
		},
		hides: (id) => !shown.has(id),
		set(id, hides) {
			if (hides === !shown.has(id)) return;
			// A new set on every change, never the one subscribers were told.
			shown = hides ? new Set([...shown].filter((each) => each !== id)) : new Set([...shown, id]);
			if (storage.available) storage.set(KEY, [...shown].join(SEPARATOR));
			for (const run of [...runs]) run(shown);
		},
	};
}
