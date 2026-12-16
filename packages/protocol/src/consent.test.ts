import { describe, expect, it } from 'vitest';
import type { SessionClaims } from './claims';
import {
	acceptConsent,
	acceptPendingSignIn,
	cancelPendingSignIn,
	CONSENT_MINIMUM_AGE,
	CONSENT_VERSION,
	hasConsent,
	termsChanged,
} from './consent';

const claims: SessionClaims = { aud: 'session', sub: 'id', name: 'Luna', kind: 'guest', exp: 1 };

// A version the player accepted before this app's, and one a newer client asked for since.
const EARLIER = '2026-10-03';
const LATER = '2027-01-15';

describe('the consent', () => {
	// What players accept is this version, at this age: changing what they accept takes a new
	// version, which asks every player again, so both stay as the API's contract states them.
	it('is the contract’s version, for players 14 or older', () => {
		expect(CONSENT_VERSION).toBe('2026-11-12');
		expect(CONSENT_MINIMUM_AGE).toBe(14);
	});

	it('is a day, so that a later version compares greater', () => {
		expect(CONSENT_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		expect(EARLIER < CONSENT_VERSION && CONSENT_VERSION < LATER).toBe(true);
	});
});

describe('hasConsent', () => {
	it('is true for a session that carries this app’s version, or a later one', () => {
		expect(hasConsent({ ...claims, consent: CONSENT_VERSION })).toBe(true);
		expect(hasConsent({ ...claims, consent: LATER })).toBe(true);
	});

	it('is false for a session that accepted none, or earlier terms', () => {
		expect(hasConsent(claims)).toBe(false);
		expect(hasConsent({ ...claims, consent: EARLIER })).toBe(false);
		expect(hasConsent({ ...claims, consent: '2020-01-01' })).toBe(false);
	});
});

describe('termsChanged', () => {
	it('is true only for a session that accepted earlier terms', () => {
		expect(termsChanged({ ...claims, consent: EARLIER })).toBe(true);
		expect(termsChanged({ ...claims, consent: '2020-01-01' })).toBe(true);
	});

	it('is false for a session that accepted none, as for a first time', () => {
		expect(termsChanged(claims)).toBe(false);
	});

	it('is false for a session that carries this app’s terms or later ones, which nothing asks', () => {
		expect(termsChanged({ ...claims, consent: CONSENT_VERSION })).toBe(false);
		expect(termsChanged({ ...claims, consent: LATER })).toBe(false);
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

	it('says where the player plays and the link’s source, only where it has them', () => {
		expect(
			acceptPendingSignIn('p.q.r', { platform: 'discord-mobile', from: 'streamer' }).body,
		).toStrictEqual({
			consent: CONSENT_VERSION,
			pending: 'p.q.r',
			platform: 'discord-mobile',
			from: 'streamer',
		});
		expect(acceptPendingSignIn(undefined, { platform: 'web' }).body).toStrictEqual({
			consent: CONSENT_VERSION,
			platform: 'web',
		});
		expect(acceptPendingSignIn().body).toStrictEqual({ consent: CONSENT_VERSION });
	});

	it('sends the version with the session', () => {
		expect(acceptConsent()).toMatchObject({
			path: '/api/account/consent',
			session: 'required',
			body: { version: CONSENT_VERSION },
		});
	});
});
