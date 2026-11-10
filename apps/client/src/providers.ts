// The accounts a player signs in with, by the names players know them by, and what their buttons
// may say.
import type { MessageKey } from '@partydita/core';
import type { Provider, WebSignInProvider } from '@partydita/protocol';

export const PROVIDER_NAMES = {
	discord: 'provider.discord',
	google: 'provider.google',
	steam: 'provider.steam',
} as const satisfies Record<Provider, MessageKey>;

/**
 * What a press on a provider's button does: sign in from the entry, sign a guest in from the
 * account screen or "Your profile", or link the provider to the account.
 */
export type ProviderAction = 'continue' | 'signIn' | 'link';

/**
 * The words on each provider's button, by what it does. Google's guidelines allow only "Sign in
 * with Google", "Sign up with Google" and "Continue with Google", in the app's language, so linking
 * Google says "Continue with Google"; Discord's button says what the press does.
 */
export const PROVIDER_BUTTON_TEXTS = {
	discord: { continue: 'entry.continueWith', signIn: 'account.signInWith', link: 'account.link' },
	google: {
		continue: 'entry.continueWith',
		signIn: 'account.signInWith',
		link: 'entry.continueWith',
	},
} as const satisfies Record<WebSignInProvider, Record<ProviderAction, MessageKey>>;
