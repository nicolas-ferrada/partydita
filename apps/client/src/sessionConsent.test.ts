import { createApiClient, createSession, type Fetch, type SessionStore } from '@partydita/core';
import { CONSENT_VERSION, type PublicUser } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createSessionConsent, type SessionConsentState } from './sessionConsent';

const USER: PublicUser = {
	id: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
	name: 'Luna',
	kind: 'user',
	avatar: null,
	character: null,
	level: 4,
};

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

let issued = 0;

// Terms the player accepted before this app's, and later ones, which a newer client asked for.
const EARLIER = '2026-10-03';
const LATER = '2027-01-15';

/**
 * A new session token, unlike any other, carrying the acceptance of this app's terms (true), of
 * none (false), or of the version given.
 */
function sessionToken(consent: boolean | string): string {
	issued += 1;
	const version = consent === true ? CONSENT_VERSION : consent;
	const claims = {
		aud: 'session',
		sub: USER.id,
		name: USER.name,
		kind: USER.kind,
		...(version === false ? {} : { consent: version }),
		exp: 1_784_000_000,
	};
	return `${base64url('{"alg":"HS256"}')}.${base64url(JSON.stringify(claims))}.c2ln${issued}`;
}

interface Answer {
	readonly status: number;
	readonly body?: unknown;
}

const failed = (status: number, error: string): Answer => ({ status, body: { error } });

/**
 * Asking for the terms, on a device that keeps `saved`, with a server that answers its calls with
 * the answers queued, in order: none when it can't be reached. It records each call, every state,
 * and each time the platform's sign-in was asked to sign in again.
 */
function setup(saved: string | undefined, { signsInAgain = false } = {}) {
	const calls: { path: string; body: unknown; session: string | undefined }[] = [];
	const answers: (Answer | undefined)[] = [];
	const fetch: Fetch = async (path, request) => {
		calls.push({
			path,
			body: request.body === undefined ? undefined : JSON.parse(request.body),
			session: request.headers.Authorization?.replace(/^Bearer /, ''),
		});
		const answer = answers.shift();
		if (answer === undefined) throw new TypeError('Failed to fetch');
		return {
			status: answer.status,
			text: async () => (answer.body === undefined ? '' : JSON.stringify(answer.body)),
		};
	};
	let kept = saved;
	const device: SessionStore = {
		savedSession: () => kept,
		saveSession: (token) => {
			kept = token;
			return true;
		},
		forgetSession: () => {
			kept = undefined;
		},
	};
	const session = createSession({
		api: createApiClient(fetch),
		identity: { available: true, ...device },
	});
	let signedInAgain = 0;
	const consent = createSessionConsent({
		session,
		signInAgain: signsInAgain ? () => void (signedInAgain += 1) : undefined,
	});
	const states: SessionConsentState['kind'][] = [];
	consent.subscribe((state) => states.push(state.kind));
	return {
		session,
		consent,
		calls,
		states,
		kept: () => kept,
		signedInAgain: () => signedInAgain,
		answer: (...next: (Answer | undefined)[]) => void answers.push(...next),
	};
}

describe('createSessionConsent', () => {
	it('asks nothing, and sends nothing, until the start is over', () => {
		const { consent, calls, states } = setup(sessionToken(false));
		expect(consent.state).toEqual({ kind: 'idle' });
		expect(states).toEqual(['idle']);
		expect(calls).toEqual([]);
	});

	it('shows "Before you play" once the start is over, for a session without the terms, once', () => {
		const { consent, states } = setup(sessionToken(false));
		consent.check('ask');
		consent.notNow();
		consent.check('ask');
		expect(states).toEqual(['idle', 'terms', 'notNow']);
	});

	it('asks nothing of a session that carries the terms, or later ones, or of no session', () => {
		for (const saved of [sessionToken(true), sessionToken(LATER), undefined]) {
			const { consent, states } = setup(saved);
			consent.check('ask');
			expect(states).toEqual(['idle']);
		}
	});

	it('says the terms changed only for a session that accepted earlier ones', () => {
		const first = setup(sessionToken(false));
		first.consent.check('ask');
		expect(first.consent.state).toEqual({ kind: 'terms', changed: false });

		const changed = setup(sessionToken(EARLIER));
		changed.consent.check('ask');
		expect(changed.consent.state).toEqual({ kind: 'terms', changed: true });
		// And still, shown again after "Not now".
		changed.consent.notNow();
		changed.consent.review();
		expect(changed.consent.state).toEqual({ kind: 'terms', changed: true });
	});

	it('records the acceptance of the changed terms, with this app’s version', async () => {
		const old = sessionToken(EARLIER);
		const next = sessionToken(true);
		const { session, consent, calls, states, kept, answer } = setup(old);
		answer({ status: 200, body: { session: next, user: USER } });
		consent.check('ask');
		await expect(consent.accept()).resolves.toEqual({ kind: 'in' });
		expect(calls).toEqual([
			{ path: '/api/account/consent', body: { version: CONSENT_VERSION }, session: old },
		]);
		expect(kept()).toBe(next);
		expect(session.state?.consent).toBe(true);
		expect(states).toEqual(['idle', 'terms', 'idle']);
	});

	it('only shows the note where the player came for their account', () => {
		const { consent, states } = setup(sessionToken(false));
		consent.check('remind');
		expect(states).toEqual(['idle', 'notNow']);
		consent.review();
		expect(states).toEqual(['idle', 'notNow', 'terms']);
	});

	it('records the acceptance on "Accept" and keeps the session that carries it', async () => {
		const old = sessionToken(false);
		const next = sessionToken(true);
		const { session, consent, calls, states, kept, answer } = setup(old);
		answer({ status: 200, body: { session: next, user: USER } });
		consent.check('ask');
		await expect(consent.accept()).resolves.toEqual({ kind: 'in' });
		expect(calls).toEqual([
			{ path: '/api/account/consent', body: { version: CONSENT_VERSION }, session: old },
		]);
		expect(kept()).toBe(next);
		expect(session.state?.consent).toBe(true);
		expect(states).toEqual(['idle', 'terms', 'idle']);
	});

	it('says this version is out of date, and keeps asking', async () => {
		const { consent, answer } = setup(sessionToken(false));
		answer(failed(409, 'consent_outdated'));
		consent.check('ask');
		await expect(consent.accept()).resolves.toEqual({ kind: 'outdated' });
		expect(consent.state).toEqual({ kind: 'terms', changed: false });
	});

	it('forgets a session whose account no longer exists, and signs in again where the platform does', async () => {
		for (const signsInAgain of [false, true]) {
			const { consent, kept, signedInAgain, answer } = setup(sessionToken(false), {
				signsInAgain,
			});
			answer(failed(401, 'session_revoked'));
			consent.check('ask');
			await expect(consent.accept()).resolves.toEqual({ kind: 'signedOut' });
			expect(kept()).toBeUndefined();
			expect(consent.state).toEqual({ kind: 'idle' });
			expect(signedInAgain()).toBe(signsInAgain ? 1 : 0);
		}
	});

	it('shows any other failure as every call does, and keeps asking', async () => {
		const cases: [Answer | undefined, object][] = [
			[failed(503, 'maintenance'), { kind: 'maintenance' }],
			[failed(429, 'too_many_requests'), { kind: 'note', text: 'failure.wait', retry: false }],
			[failed(500, 'internal'), { kind: 'note', text: 'failure.unexpected', retry: true }],
			[undefined, { kind: 'note', text: 'failure.offline', retry: true }],
		];
		for (const [failure, shown] of cases) {
			const { consent, answer } = setup(sessionToken(false));
			answer(failure);
			consent.check('ask');
			await expect(consent.accept()).resolves.toEqual(shown);
			expect(consent.state).toEqual({ kind: 'terms', changed: false });
		}
	});

	it('shows "Before you play" where the server refused a step for want of the terms the session seemed to carry', async () => {
		const old = sessionToken(true);
		const next = sessionToken(true);
		const { consent, calls, states, kept, answer } = setup(old);
		consent.check('ask');
		expect(states).toEqual(['idle']);
		consent.refused();
		expect(states).toEqual(['idle', 'terms']);
		answer({ status: 200, body: { session: next, user: USER } });
		await expect(consent.accept()).resolves.toEqual({ kind: 'in' });
		expect(calls).toEqual([
			{ path: '/api/account/consent', body: { version: CONSENT_VERSION }, session: old },
		]);
		expect(kept()).toBe(next);
		expect(states).toEqual(['idle', 'terms', 'idle']);
	});

	it('shows it after "Not now" too, but never without a session', () => {
		const declined = setup(sessionToken(false));
		declined.consent.check('ask');
		declined.consent.notNow();
		declined.consent.refused();
		expect(declined.states).toEqual(['idle', 'terms', 'notNow', 'terms']);

		const none = setup(undefined);
		none.consent.refused();
		expect(none.states).toEqual(['idle']);
	});

	it('sends nothing on "Accept" or "Not now" while nothing is asked', async () => {
		const { consent, calls, states } = setup(sessionToken(false));
		await expect(consent.accept()).resolves.toEqual({ kind: 'expired' });
		consent.notNow();
		consent.review();
		expect(calls).toEqual([]);
		expect(states).toEqual(['idle']);
	});

	it('stops asking once the session is gone, or carries the terms however it came to', async () => {
		const gone = setup(sessionToken(false));
		gone.consent.check('ask');
		gone.session.logOut();
		expect(gone.states).toEqual(['idle', 'terms', 'idle']);

		const accepted = setup(sessionToken(false));
		accepted.answer({ status: 200, body: { session: sessionToken(true), user: USER } });
		accepted.consent.check('remind');
		await accepted.session.renew();
		expect(accepted.states).toEqual(['idle', 'notNow', 'idle']);
	});
});
