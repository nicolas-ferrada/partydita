// Who the player is to the server: the session token the platform keeps on the device, and how a
// player signs in there.
import type { LoginReturn } from '@partydita/protocol';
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
	/** Forgets the session token kept on the device, the previous client's included. */
	forgetSession(): void;
}

export interface Identity extends SessionStore {
	/**
	 * The entry: a screen where a player with no session signs in, as a guest once they accept the
	 * terms. Unavailable where the platform signs the player in by itself, as Discord's Activity
	 * does.
	 */
	readonly entry: Capability<object>;
	/**
	 * The platform signs the player in by itself, with the account it runs under, as Discord's
	 * Activity does with the player's Discord account. Unavailable where a player signs in on the
	 * entry.
	 */
	readonly signIn: Capability<PlatformSignIn>;
	/**
	 * Signing in with a provider, such as Discord or Google, by sending the whole page to its
	 * sign-in and back, as a browser does. Unavailable where the page can't leave, as in Discord's
	 * Activity.
	 */
	readonly redirect: Capability<SignInRedirect>;
}

/** A sign-in by redirect: the whole page goes to the provider, which sends it back. */
export interface SignInRedirect {
	/** Sends the whole page to `url`, the provider's sign-in. */
	go(url: string): void;
	/**
	 * How the sign-in that sent the page back went, or undefined when the page isn't its return.
	 * A page opened from no sign-in but to go on to the account screen says only that, as a link
	 * to it does. The first call reads it and removes its parameters from the page's address,
	 * keeping any others, so that a reload doesn't repeat it. Every later call says undefined.
	 */
	takeReturn(): LoginReturn | undefined;
}

/** Signing the player in with the account the platform runs under. */
export interface PlatformSignIn {
	/**
	 * Asks the platform for a code that signs its account in on the server, asking the player to
	 * authorize the app only where they haven't yet. Settles with the code, or as declined when the
	 * player said no. Rejects when the platform can't ask, as when it never got ready.
	 */
	authorize(): Promise<Authorization>;
	/**
	 * The player's account on the platform, for what the platform does with it, as sharing an image
	 * to Discord's chat. Unavailable where nothing needs it.
	 */
	readonly account: Capability<PlatformAccount>;
}

/** The player's account on the platform, which the platform's own token opens. */
export interface PlatformAccount {
	/**
	 * Hands the platform its own token for the player's account, which the server answers a sign-in
	 * with the platform's code with. The platform keeps it only in memory, for as long as the page
	 * lives. A token that opened the account keeps it open, and a later one is used only where the
	 * earlier ones didn't.
	 */
	authenticate(token: string): void;
}

/** What asking the platform for a sign-in came to. */
export type Authorization =
	| { readonly kind: 'code'; readonly code: string }
	/** The player said no in the platform's own dialog. */
	| { readonly kind: 'declined' };

/** The part of the Web Storage API the identity uses, so that core needs no DOM. */
export interface ErasableStore extends KeyValueStore {
	removeItem(key: string): void;
}

// Outside the preferences' prefix, so that no preference can read or overwrite it.
export const SESSION_KEY = 'partydita:session';

/**
 * Where the previous client kept its session on the same origins, in the same storage, which the
 * carry-over copies from and leaves in place.
 */
export const PREVIOUS_SESSION_KEY = 'flutter.party.session';

/**
 * Keeps the session token in the store that `open` returns, such as localStorage. Where the store
 * can't be reached, or a read or a write fails, nothing is kept and nothing throws.
 */
export function identityStorage(open: () => ErasableStore | null | undefined): SessionStore {
	const store = reach(open);
	return {
		savedSession() {
			try {
				return store?.getItem(SESSION_KEY) ?? undefined;
			} catch {
				return undefined;
			}
		},
		saveSession(token) {
			if (!store) return false;
			try {
				store.setItem(SESSION_KEY, token);
				return true;
			} catch {
				return false;
			}
		},
		forgetSession() {
			// The previous client's session goes too, so that going back to that client never signs in
			// again a player who left here.
			for (const key of [SESSION_KEY, PREVIOUS_SESSION_KEY]) {
				try {
					store?.removeItem(key);
				} catch {
					// Nothing to do: removing needs no room, so it fails only on a store that can't be
					// reached, which kept nothing.
				}
			}
		},
	};
}
