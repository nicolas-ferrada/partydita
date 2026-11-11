import { describe, expect, it } from 'vitest';
import type { SessionClaims } from './claims';
import {
	acceptConsent,
	acceptPendingSignIn,
	cancelPendingSignIn,
	CONSENT_MINIMUM_AGE,
	CONSENT_VERSION,
	hasConsent,
} from './consent';

const claims: SessionClaims = { aud: 'session', sub: 'id', name: 'Luna', kind: 'guest', exp: 1 };

describe('the consent', () => {
	// Players have accepted this version, at this age: changing what they accept takes a new version,
	// which asks every player again, so both stay as the API's contract states them.
	it('is the contract’s version, for players 14 or older', () => {
		expect(CONSENT_VERSION).toBe('2026-10-03');
		expect(CONSENT_MINIMUM_AGE).toBe(14);
	});
});

describe('hasConsent', () => {
	it('is true only for a session that carries this app’s version', () => {
		expect(hasConsent({ ...claims, consent: CONSENT_VERSION })).toBe(true);
		expect(hasConsent(claims)).toBe(false);
		expect(hasConsent({ ...claims, consent: '2020-01-01' })).toBe(false);
	});
});

describe('accepting the terms', () => {
	it('finishes a pending sign-in with its token, or with none on the web', () => {
		expect(acceptPendingSignIn('p.q.r')).toMatchObject({
			path: '/api/auth/pending',
			session: 'none',
			body: { pending: 'p.q.r', consent: CONSENT_VERSION },
		});
		expect(acceptPendingSignIn().body).toEqual({ consent: CONSENT_VERSION });
		expect(cancelPendingSignIn()).toMatchObject({
			path: '/api/auth/pending/cancel',
			session: 'none',
		});
	});

	it('sends the version with the session', () => {
		expect(acceptConsent()).toMatchObject({
			path: '/api/account/consent',
			session: 'required',
			body: { version: CONSENT_VERSION },
		});
	});
});
