// Preference storage on top of a browser-style key-value store, such as localStorage.
import { UNAVAILABLE, type Capability } from './capability';
import type { PreferenceStorage } from './platform';

/** The part of the Web Storage API this uses, so that core needs no DOM. */
export interface KeyValueStore {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
}

// Other apps can share the origin, such as on a local dev server.
export const PREFIX = 'partydita.';

/**
 * Preference storage on the store that `open` returns, or unavailable if it can't be reached.
 * Once reached, a read or write that fails, such as on a full store, never throws.
 */
export function preferenceStorage(
	open: () => KeyValueStore | null | undefined,
): Capability<PreferenceStorage> {
	const store = reach(open);
	if (!store) return UNAVAILABLE;
	return {
		available: true,
		get(key) {
			try {
				return store.getItem(PREFIX + key) ?? undefined;
			} catch {
				return undefined;
			}
		},
		set(key, value) {
			try {
				store.setItem(PREFIX + key, value);
				return true;
			} catch {
				return false;
			}
		},
	};
}

/**
 * The store that `open` returns, or undefined when it can't be reached. Reaching localStorage
 * throws when the browser blocks site data, and gives null in a web view with storage turned off.
 */
export function reach<Store>(open: () => Store | null | undefined): Store | undefined {
	try {
		return open() ?? undefined;
	} catch {
		return undefined;
	}
}
