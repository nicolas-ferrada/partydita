// "Accept" on "Before you play": sends the call that records the player's acceptance of the terms,
// and keeps the session it answers. A failure says what the screen shows instead.
import { describeFailure, type Failure, type Session } from '@partydita/core';
import type {
	ApiRequest,
	AuthResult,
	ConsentErrorCode,
	PendingErrorCode,
} from '@partydita/protocol';

/** What a press of "Accept" came to. */
export type Acceptance =
	/** The terms are accepted, and the session keeps the player. */
	| { readonly kind: 'in' }
	/** The server is in maintenance: its screen shows, and its "Try again" presses again. */
	| { readonly kind: 'maintenance' }
	/** The sign-in that waited for the terms ran out: it starts again. */
	| { readonly kind: 'expired' }
	/** The session's account no longer exists, and the session is forgotten. */
	| { readonly kind: 'signedOut' }
	/** The terms this version sends aren't the current ones: it's out of date. */
	| { readonly kind: 'outdated' }
	/** A failure any call can meet, shown where the button is. */
	| Extract<Failure, { kind: 'note' }>;

const IN: Acceptance = { kind: 'in' };
const EXPIRED: Acceptance = { kind: 'expired' };
const SIGNED_OUT: Acceptance = { kind: 'signedOut' };
const OUTDATED: Acceptance = { kind: 'outdated' };

/**
 * Sends `request`, the caller's call that accepts the terms, a pending sign-in's or a session's,
 * and keeps the session it answers. Never rejects: a failure comes back as what it shows.
 */
export async function acceptTerms(
	session: Pick<Session, 'replaceWith'>,
	request: ApiRequest<AuthResult, PendingErrorCode | ConsentErrorCode>,
): Promise<Acceptance> {
	try {
		await session.replaceWith(request);
		return IN;
	} catch (error) {
		const failure = describeFailure(error, request.errors);
		if (failure.kind !== 'own') return failure;
		if (failure.code === 'login_expired') return EXPIRED;
		if (failure.code === 'session_revoked') return SIGNED_OUT;
		return OUTDATED;
	}
}
