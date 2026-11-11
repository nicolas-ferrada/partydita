// What the account screen offers for the accounts a player signs in with: a guest signs in with a
// provider, which keeps everything; an account lists its linked ones, links another, and unlinks
// one while another stays. Linking and signing in take the whole page to the provider and back, so
// only where the platform can do that; unlinking goes with them.
import {
	WEB_SIGN_IN_PROVIDERS,
	type Me,
	type OAuthStart,
	type Provider,
	type WebSignInProvider,
} from '@partydita/protocol';

/** A linked account, and whether the screen offers to unlink it. */
export interface LinkedRow {
	readonly provider: Provider;
	readonly unlink: boolean;
}

/** What the screen offers for the player's accounts. */
export type AccountsOffer =
	/** A guest has none: the providers they can sign in with, none where the page can't leave. */
	| { readonly kind: 'guest'; readonly signIn: readonly WebSignInProvider[] }
	/** An account's linked ones, Discord first, and the providers it can link besides. */
	| {
			readonly kind: 'account';
			readonly linked: readonly LinkedRow[];
			readonly link: readonly WebSignInProvider[];
	  };

/**
 * A sign-in that comes back to the screen: a guest's from it, which converts or merges the guest,
 * or the entry's, on a page on its way there.
 */
export const SIGN_IN_START: OAuthStart = { open: 'account' };

/** Linking a provider to the signed-in account, and coming back to the screen. */
export const LINK_START: OAuthStart = { intent: 'link', open: 'account' };

/**
 * The providers a guest signs in with, from the account screen and "Your profile" alike: every one
 * where the platform can take the page to a provider and back (`manage`), and none elsewhere.
 */
export function guestSignIns(manage: boolean): readonly WebSignInProvider[] {
	return manage ? WEB_SIGN_IN_PROVIDERS : [];
}

/**
 * What the screen offers for `me`'s accounts. `manage` says whether the platform can take the page
 * to a provider and back: without it, the linked accounts are only listed. An account is unlinked
 * only while another stays, so the server never has to refuse the last one.
 */
export function accountsOffer(me: Me, manage: boolean): AccountsOffer {
	if (me.user.kind === 'guest') return { kind: 'guest', signIn: guestSignIns(manage) };
	// One row per provider, however the server lists them.
	const linked = [...new Set(me.accounts.map(({ provider }) => provider))];
	const unlink = manage && linked.length > 1;
	return {
		kind: 'account',
		linked: linked.map((provider) => ({ provider, unlink })),
		link: manage ? WEB_SIGN_IN_PROVIDERS.filter((provider) => !linked.includes(provider)) : [],
	};
}
