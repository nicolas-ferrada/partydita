// What the account screen offers for leaving: logging out on this device, switching account,
// logging out everywhere, and deleting the account, which every player is offered. It goes by who
// the player is and by what the platform's identity offers, never by which platform it is.
import type { AccountKind } from '@partydita/protocol';

/** A way out that asks first: logging out everywhere, or deleting the account. */
export type Ending = 'everywhere' | 'delete';

/** What the account screen offers besides deleting the account. */
export interface LeaveOffer {
	/**
	 * "Log out" on this device, and "Switch account", which logs out first, for the entry to sign
	 * in on again.
	 */
	readonly logOut: boolean;
	/** "Log out everywhere": on every device, this one included. */
	readonly everywhere: boolean;
	/**
	 * The account is the one the platform signs the player in with: where logging out would be,
	 * the screen says that switching accounts is the platform's.
	 */
	readonly platformAccount: boolean;
}

/**
 * What the account screen offers a player of `kind`. `entry` says whether the platform has an
 * entry, where a player with no session signs in.
 * - An account logs out, and switches account, only where there's an entry to come back to. Where
 *   the platform signs the player in by itself, as Discord's Activity does, the account is the
 *   platform's, and the screen says so instead.
 * - A guest logs out nowhere, not even everywhere, which logs out this device too: a guest who
 *   loses their session loses their profile, with no way back. They sign in with a provider
 *   instead, which keeps everything.
 */
export function leaveOffer(kind: AccountKind, entry: boolean): LeaveOffer {
	const account = kind === 'user';
	return { logOut: account && entry, everywhere: account, platformAccount: account && !entry };
}
