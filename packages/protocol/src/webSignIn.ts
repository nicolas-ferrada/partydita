// Signing in with Discord or Google in a browser: a full-page redirect to the provider and back,
// then picking up the session. The flow's cookies need the page on the server's own origin, which
// a same-origin fetch sends by default. The session never travels in a URL.
import { object, parser, ProtocolError, string, type Parse, type Reader } from './parse';
import type { WebSignInProvider } from './providers';
import type { ApiRequest } from './request';
import { parseAuthResult, type AuthResult } from './session';

export interface OAuthStart {
	/** Adds the provider to the signed-in account, which needs a user's session, not a guest's. */
	readonly intent?: 'link';
	/** An invite code to come back to: 4 letters, anything else ignored. */
	readonly room?: string;
	/** Comes back to the account screen. */
	readonly open?: 'account';
}

/** Where to send the whole page: the provider's authorization. */
export interface OAuthRedirect {
	readonly url: string;
}

// The page navigates to it, so nothing but https gets through, such as a javascript: URL.
const httpsUrl: Reader<string> = (value, at) => {
	const url = string(value, at);
	if (!url.startsWith('https://')) throw new ProtocolError(at, 'an https URL');
	return url;
};

export const parseOAuthRedirect: Parse<OAuthRedirect> = parser(
	object((redirect) => ({ url: redirect.required('url', httpsUrl) })),
);

/**
 * - `link_needs_account`: linking needs a user's session.
 * - `unauthorized`: the session sent no longer works. Forget it, and start again without it.
 * - `google_not_configured`: this environment has no Google sign-in.
 */
export const WEB_SIGN_IN_START_ERROR_CODES = [
	'link_needs_account',
	'unauthorized',
	'google_not_configured',
] as const;

export type WebSignInStartErrorCode = (typeof WEB_SIGN_IN_START_ERROR_CODES)[number];

/**
 * Starts a sign-in by redirect. A guest's session, sent along, becomes the account or merges into
 * it, and a user's links the provider with `intent: 'link'`. Then navigate the whole page to the
 * answer's `url`: no popups, which browsers inside other apps block.
 */
export function startWebSignIn(
	provider: WebSignInProvider,
	start: OAuthStart = {},
): ApiRequest<OAuthRedirect, WebSignInStartErrorCode> {
	return {
		method: 'POST',
		path: `/api/auth/${provider}/start`,
		session: 'optional',
		body: start,
		parse: parseOAuthRedirect,
		errors: WEB_SIGN_IN_START_ERROR_CODES,
	};
}

/** `login_expired`: nothing to pick up, already picked up or too late. */
export const HANDOFF_ERROR_CODES = ['login_expired'] as const;

export type HandoffErrorCode = (typeof HANDOFF_ERROR_CODES)[number];

/** Picks up, once, the session that a sign-in by redirect left in a cookie. */
export function pickUpWebSignIn(): ApiRequest<AuthResult, HandoffErrorCode> {
	return {
		method: 'POST',
		path: '/api/auth/handoff',
		session: 'none',
		parse: parseAuthResult,
		errors: HANDOFF_ERROR_CODES,
	};
}
