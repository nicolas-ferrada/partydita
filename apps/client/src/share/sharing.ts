// The game's result the player shares as an image, while its dialog shows over the game, as a store:
// what the game handed over and which game it was, or null. While it shows, Back closes it before
// anything else, and it closes as the game ends. With the entry, as the menus are: what the dialog
// draws and shares comes in a chunk of its own.
import type { SharedGame } from '../gameHost/host';
import { createStore } from '../gameHost/store';

export interface Sharing {
	/** A store's subscribe: calls `run` with the result that shows, or null, now and on every change. */
	subscribe(run: (shared: SharedGame | null) => void): () => void;
	readonly state: SharedGame | null;
	/** Shows `shared`, in place of any that showed. */
	open(shared: SharedGame): void;
	close(): void;
	/** Back (Escape, B): closes it, if it shows, and says whether it did. */
	back(): boolean;
}

export function createSharing(): Sharing {
	const store = createStore<SharedGame | null>(null);
	return {
		subscribe: store.subscribe,
		get state() {
			return store.state;
		},
		open: (shared) => store.set(shared),
		close: () => store.set(null),
		back() {
			if (store.state === null) return false;
			store.set(null);
			return true;
		},
	};
}
