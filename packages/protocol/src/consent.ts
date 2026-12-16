// Accepting the terms of use and the privacy policy: finishing a pending sign-in, or a session's.
import type { SessionClaims } from './claims';
import type { Arrival } from './linkSource';
import { noContent, type ApiRequest } from './request';
import { parseAuthResult, type AuthResult } from './session';

/**
 * The version of the terms this app asks players to accept, sent exactly when they do. A version is
 * the day of the texts it accepts, `YYYY-MM-DD`, so a later one compares greater as a string. A
 * server that no longer takes it answers `consent_outdated`: this app is out of date.
 */
export const CONSENT_VERSION = '2026-11-12';

/** The youngest a player may be: accepting the terms confirms the player is this old or older. */
export const CONSENT_MINIMUM_AGE = 14;

/**
 * Whether a session carries the acceptance of this app's terms, or of later ones, which a newer
 * client asked for. Without it, renew the session first, since the player may have accepted on
 * another device, and then ask once.
 */
export function hasConsent(claims: SessionClaims): boolean {
	return claims.consent !== undefined && claims.consent >= CONSENT_VERSION;
}

/**
 * Whether a session accepted earlier terms than this app's, which changed since, so that asking
 * again says they changed. One that accepted none is asked for the first time.
 */
export function termsChanged(claims: SessionClaims): boolean {
	return claims.consent !== undefined && claims.consent < CONSENT_VERSION;
}

export interface PendingAccept extends Partial<Arrival> {
	/** The token from the `consent_required` error, left out on the web, which keeps it in a cookie. */
	readonly pending?: string;
	readonly consent: string;
}

/**
 * - `login_expired`: no pending sign-in, or it ran out. Start the sign-in again.
 * - `consent_outdated`: the server doesn't take this app's consent version: it's out of date.
 */
export const PENDING_ERROR_CODES = ['login_expired', 'consent_outdated'] as const;

export type PendingErrorCode = (typeof PENDING_ERROR_CODES)[number];

/**
 * "Accept" on a sign-in that waited for it: creates the account, or converts or merges the guest
 * into it, and records the acceptance. Pass the pending token in the Activity and the native
 * apps, and none on the web. `arrival` says where the player plays and the source of the link that
 * brought them, which the server only counts.
 */
export function acceptPendingSignIn(
	pending?: string,
	arrival?: Arrival,
): ApiRequest<AuthResult, PendingErrorCode> {
	const body: PendingAccept = {
		consent: CONSENT_VERSION,
		...(pending === undefined ? {} : { pending }),
		...arrival,
	};
	return {
		method: 'POST',
		path: '/api/auth/pending',
		session: 'none',
		body,
		parse: parseAuthResult,
		errors: PENDING_ERROR_CODES,
	};
}

/** "Not now" on the web: forgets the pending sign-in's cookie. Elsewhere, drop the token. */
export function cancelPendingSignIn(): ApiRequest<void, never> {
	return {
		method: 'POST',
		path: '/api/auth/pending/cancel',
		session: 'none',
		parse: noContent,
		errors: [],
	};
}

export interface ConsentAccept {
	readonly version: string;
}

/**
 * - `session_revoked`: the account no longer exists. Forget the session.
 * - `consent_outdated`: the server doesn't take this app's consent version: it's out of date.
 */
export const CONSENT_ERROR_CODES = ['session_revoked', 'consent_outdated'] as const;

export type ConsentErrorCode = (typeof CONSENT_ERROR_CODES)[number];

/**
 * "Accept" for a signed-in player whose session lacks this app's consent, or carries earlier
 * terms. The new session carries it, and asking again changes nothing.
 */
export function acceptConsent(): ApiRequest<AuthResult, ConsentErrorCode> {
	const body: ConsentAccept = { version: CONSENT_VERSION };
	return {
		method: 'POST',
		path: '/api/account/consent',
		session: 'required',
		body,
		parse: parseAuthResult,
		errors: CONSENT_ERROR_CODES,
	};
}
