// What a sign-in, a renewal or an account change answers, and renewing a session.
import { object, parser, string, type Parse, type Reader } from './parse';
import type { ApiRequest } from './request';
import { publicUser, type PublicUser } from './user';

/** What every sign-in, renewal and account change answers. */
export interface AuthResult {
	/** The session token, to store on the device in place of any older one. */
	readonly session: string;
	readonly user: PublicUser;
}

export const authResult: Reader<AuthResult> = object((result) => ({
	session: result.required('session', string),
	user: result.required('user', publicUser),
}));

export const parseAuthResult: Parse<AuthResult> = parser(authResult);

/**
 * Before asking for a room ticket, the session is renewed first when less than this is left
 * before its `exp`.
 */
export const TICKET_RENEWAL_MARGIN_MS = 12 * 60 * 60 * 1000;

/**
 * How many days a session can go unused and still be renewed, as the API documents its `rexp`: a
 * guest who plays no longer than that apart keeps their profile. Only shown, as a guest is told it.
 */
export const SESSION_RENEWABLE_DAYS = 60;

/**
 * Each of them means the session is dead: the device forgets it.
 * - `unauthorized`: not a session of the server's.
 * - `session_expired`: past its `rexp`, unused for too long.
 * - `session_revoked`: the account no longer exists, or the player logged out everywhere.
 */
export const REFRESH_ERROR_CODES = ['unauthorized', 'session_expired', 'session_revoked'] as const;

export type RefreshErrorCode = (typeof REFRESH_ERROR_CODES)[number];

/**
 * Renews the session, even past its `exp`, while its `rexp` hasn't passed. The new session carries
 * the nickname, avatar, level and consent as they are now. A renewal is due at every start, before
 * a room ticket (`TICKET_RENEWAL_MARGIN_MS`), and after any `unauthorized` from another endpoint.
 * One that comes back after the player logged out on this device is dropped.
 */
export function refreshSession(): ApiRequest<AuthResult, RefreshErrorCode> {
	return {
		method: 'POST',
		path: '/api/auth/refresh',
		session: 'required',
		parse: parseAuthResult,
		errors: REFRESH_ERROR_CODES,
	};
}
