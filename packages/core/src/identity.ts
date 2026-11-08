// Who the player is to the server: the session token the platform keeps on the device, and how a
// player with no session signs in there.
import type { Capability } from './capability';
import { reach, type KeyValueStore } from './storage';

/**
 * The session token, kept on the device between visits, apart from the preferences. None of it
 * throws: a device that can't store the token keeps the session only while the page lives.
 */
export interface SessionStore {
	/** The session token kept on the device, or undefined when there's none or it can't be read now. */
	savedSession(): string | undefined;
	/** Keeps a session token in place of any older one, and says whether it could. */
	saveSession(token: string): boolean;
	/** Forgets the session token kept on the device. */
	forgetSession(): void;
}

export interface Identity extends SessionStore {
	/**
	 * The entry: a screen where a player with no session signs in, as a guest once they accept the
	 * terms. Unavailable where the platform signs the player in by itself, as Discord's Activity
	 * does.
	 */
	readonly entry: Capability<object>;
}

/** The part of the Web Storage API the identity uses, so that core needs no DOM. */
export interface ErasableStore extends KeyValueStore {
	removeItem(key: string): void;
}

// Outside the preferences' prefix, so that no preference can read or overwrite it.
const KEY = 'partydita:session';

/**
 * Keeps the session token in the store that `open` returns, such as localStorage. Where the store
 * can't be reached, or a read or a write fails, nothing is kept and nothing throws.
 */
export function identityStorage(open: () => ErasableStore | null | undefined): SessionStore {
	const store = reach(open);
	return {
		savedSession() {
			try {
				return store?.getItem(KEY) ?? undefined;
			} catch {
				return undefined;
			}
		},
		saveSession(token) {
			if (!store) return false;
			try {
				store.setItem(KEY, token);
				return true;
			} catch {
				return false;
			}
		},
		forgetSession() {
			try {
				store?.removeItem(KEY);
			} catch {
				// Nothing to do: removing needs no room, so it fails only on a store that can't be
				// reached, which kept nothing.
			}
		},
	};
}
