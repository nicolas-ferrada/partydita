// Where a sign-in by redirect comes back: the parameters the server adds to the page's query.
import { ROOM_PARAM } from './roomLink';

/**
 * The query's parameters that a sign-in's return sets. The page reads them once and then removes
 * them from the address bar, so that a reload doesn't repeat them.
 */
export const LOGIN_RETURN_PARAMS = ['login', 'login_error', ROOM_PARAM, 'open'] as const;

/**
 * Why a sign-in by redirect failed:
 * - `login_expired`: the flow ran out, or its cookie is gone. Start again.
 * - `login_denied`: the player said no at the provider. It needs no error.
 * - `account_in_use`: linking, that provider account belongs to another account. Two accounts
 *   are never merged.
 * - `too_many_logins`: too many sign-ins from this network for now.
 * - `bad_code`, `missing_code`, `bad_google_token`, `discord_exchange_failed`,
 *   `discord_rate_limited`, `discord_user_failed` and `google_failed`: as the provider's sign-in
 *   answers them.
 * - `discord_not_configured` and `google_not_configured`: this environment lacks that provider.
 * - `session_revoked`: the session sent along belongs to an account that no longer exists.
 * - `profile_failed` and `internal`: the server failed. Try again.
 */
export const LOGIN_ERROR_CODES = [
	'login_expired',
	'login_denied',
	'account_in_use',
	'too_many_logins',
	'bad_code',
	'missing_code',
	'bad_google_token',
	'discord_exchange_failed',
	'discord_rate_limited',
	'discord_user_failed',
	'discord_not_configured',
	'google_failed',
	'google_not_configured',
	'session_revoked',
	'profile_failed',
	'internal',
] as const;

export type LoginErrorCode = (typeof LOGIN_ERROR_CODES)[number];

/** How a sign-in by redirect went. */
export type LoginOutcome =
	/** Signed in: pick up the session (`pickUpWebSignIn`). */
	| { readonly kind: 'signed-in' }
	/**
	 * The account must accept the terms first: "Before you play". "Accept" finishes the sign-in
	 * with `acceptPendingSignIn()`, with no token, and "Not now" calls `cancelPendingSignIn`.
	 */
	| { readonly kind: 'consent-required' }
	/** It failed. The code is a string, since the server may send one this app doesn't know. */
	| { readonly kind: 'failed'; readonly error: string };

export interface LoginReturn {
	/** Missing when the query isn't a sign-in's return. */
	readonly outcome?: LoginOutcome;
	/** The invite code the sign-in started with, to go on to. */
	readonly room?: string;
	/** The sign-in started from the account screen, to go back to. */
	readonly open?: 'account';
}

/** Reads a page's query, such as `?login=discord&room=ABCD`, with or without its `?`. */
export function readLoginReturn(query: string): LoginReturn {
	const params = new URLSearchParams(query);
	// An empty parameter counts as a missing one.
	const read = (name: (typeof LOGIN_RETURN_PARAMS)[number]) => params.get(name) || undefined;
	const outcome = outcomeOf(read('login'), read('login_error'));
	const room = read(ROOM_PARAM);
	return {
		...(outcome === undefined ? {} : { outcome }),
		...(room === undefined ? {} : { room }),
		...(read('open') === 'account' ? { open: 'account' as const } : {}),
	};
}

// `login` names the provider, which picking up the session doesn't need.
function outcomeOf(login: string | undefined, error: string | undefined): LoginOutcome | undefined {
	if (error === 'consent_required') return { kind: 'consent-required' };
	if (error !== undefined) return { kind: 'failed', error };
	if (login !== undefined) return { kind: 'signed-in' };
	return undefined;
}
