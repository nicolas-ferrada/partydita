// When the session is renewed, and when a failure means it's dead.
import {
	isErrorCode,
	REFRESH_ERROR_CODES,
	TICKET_RENEWAL_MARGIN_MS,
	type ApiRequest,
	type SessionClaims,
} from '@partydita/protocol';
import { ApiError } from '../api/errors';

/** Whether a session must be renewed before a room ticket: too little is left before its `exp`. */
export function renewalDueForTicket(claims: SessionClaims, now: number): boolean {
	// The claims' times are in seconds.
	return claims.exp * 1000 - now < TICKET_RENEWAL_MARGIN_MS;
}

/**
 * Whether a call that sent the session, and failed with `error`, calls for renewing the session and
 * retrying: a generic `401 unauthorized`. An endpoint that answers `unauthorized` with a meaning of
 * its own lists it among its codes, and its caller handles it.
 */
export function renewsAfter(request: ApiRequest<unknown, string>, error: unknown): boolean {
	return (
		error instanceof ApiError &&
		error.status === 401 &&
		error.code === 'unauthorized' &&
		!isErrorCode(request.errors, 'unauthorized')
	);
}

/**
 * Whether a call that sent the session failed because its account no longer exists, which any
 * call that takes the session may answer: the device forgets it.
 */
export function revokesSession(error: unknown): boolean {
	return error instanceof ApiError && error.code === 'session_revoked';
}

/** Whether a renewal's failure means the session is dead, and the device forgets it. */
export function endsSession(error: unknown): boolean {
	return error instanceof ApiError && isErrorCode(REFRESH_ERROR_CODES, error.code);
}
