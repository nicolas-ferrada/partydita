import {
	getMe,
	refreshSession,
	REFRESH_ERROR_CODES,
	signInWithGoogleNative,
	startWebSignIn,
	type SessionClaims,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ApiError, NetworkError } from '../api/errors';
import { endsSession, renewalDueForTicket, renewsAfter, revokesSession } from './renewal';

const NOW = Date.UTC(2026, 10, 7, 12);
const HOUR_MS = 60 * 60 * 1000;

/** Claims whose `exp` is `left` milliseconds from NOW, rounded to a second as a token's are. */
function endingIn(left: number): SessionClaims {
	return { aud: 'session', sub: 'id', name: 'Luna', kind: 'guest', exp: (NOW + left) / 1000 };
}

describe('renewalDueForTicket', () => {
	it('is due once fewer than 12 hours are left before the session’s exp', () => {
		expect(renewalDueForTicket(endingIn(24 * HOUR_MS), NOW)).toBe(false);
		expect(renewalDueForTicket(endingIn(12 * HOUR_MS), NOW)).toBe(false);
		expect(renewalDueForTicket(endingIn(12 * HOUR_MS - 1000), NOW)).toBe(true);
		expect(renewalDueForTicket(endingIn(HOUR_MS), NOW)).toBe(true);
	});

	it('is due for a session already past its exp', () => {
		expect(renewalDueForTicket(endingIn(-HOUR_MS), NOW)).toBe(true);
	});
});

describe('renewsAfter', () => {
	const unauthorized = new ApiError(401, { error: 'unauthorized' });

	it('renews after a generic 401 unauthorized', () => {
		expect(renewsAfter(getMe(), unauthorized)).toBe(true);
	});

	it('leaves an unauthorized that an endpoint answers with a meaning of its own to its caller', () => {
		expect(renewsAfter(refreshSession(), unauthorized)).toBe(false);
		expect(renewsAfter(startWebSignIn('google'), unauthorized)).toBe(false);
		expect(
			renewsAfter(signInWithGoogleNative({ idToken: 'id', nonce: 'nonce' }), unauthorized),
		).toBe(false);
	});

	it('doesn’t renew after any other failure', () => {
		const others = [
			new ApiError(401, { error: 'session_expired' }),
			new ApiError(403, { error: 'unauthorized' }),
			new ApiError(409, { error: 'session_revoked' }),
			new ApiError(503, { error: 'maintenance' }),
			new NetworkError(),
			new Error('unauthorized'),
		];
		for (const error of others) expect(renewsAfter(getMe(), error)).toBe(false);
	});
});

describe('revokesSession', () => {
	it('says the session’s account no longer exists on a session_revoked', () => {
		expect(revokesSession(new ApiError(401, { error: 'session_revoked' }))).toBe(true);
	});

	it('says nothing of the account on any other failure', () => {
		const others = [
			new ApiError(401, { error: 'unauthorized' }),
			new ApiError(401, { error: 'session_expired' }),
			new ApiError(503, { error: 'maintenance' }),
			new NetworkError(),
			new Error('session_revoked'),
		];
		for (const error of others) expect(revokesSession(error)).toBe(false);
	});
});

describe('endsSession', () => {
	it('ends the session on each code a renewal answers for a dead one', () => {
		for (const code of REFRESH_ERROR_CODES) {
			expect(endsSession(new ApiError(401, { error: code }))).toBe(true);
		}
	});

	it('keeps it on any other failure, which says nothing of the session', () => {
		const others = [
			new ApiError(503, { error: 'maintenance' }),
			new ApiError(500, { error: 'internal' }),
			new ApiError(429, { error: 'too_many_requests' }),
			new NetworkError(),
			new Error('session_revoked'),
		];
		for (const error of others) expect(endsSession(error)).toBe(false);
	});
});
