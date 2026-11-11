// The address of a link to a new tab that a controller's A pressed, where the browser wouldn't open
// it from the controller, while a dialog shows it, as a store. While it shows, Back closes it before
// it goes back anywhere else.
import { writable } from 'svelte/store';

export interface BlockedLink {
	/** A store's subscribe: calls `run` with the address shown, if any, now and on every change. */
	subscribe(run: (address: string | undefined) => void): () => void;
	/** The address shown, or undefined while none is. */
	readonly shown: string | undefined;
	show(address: string): void;
	close(): void;
	/** Back (Escape, B): closes it, if it shows an address, and says whether it did. */
	back(): boolean;
}

export function createBlockedLink(): BlockedLink {
	let shown: string | undefined;
	const store = writable<string | undefined>(undefined);
	const set = (address: string | undefined): void => {
		shown = address;
		store.set(address);
	};
	return {
		subscribe: store.subscribe,
		get shown() {
			return shown;
		},
		show: set,
		close: () => set(undefined),
		back() {
			if (shown === undefined) return false;
			set(undefined);
			return true;
		},
	};
}
