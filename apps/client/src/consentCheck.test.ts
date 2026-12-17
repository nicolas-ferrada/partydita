import {
	createApiClient,
	createSession,
	UNAVAILABLE,
	type Authorization,
	type Fetch,
	type SessionStore,
} from '@partydita/core';
import { CONSENT_VERSION, type PublicUser } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createActivitySignIn } from './activitySignIn';
import { checkConsentAfterStart } from './consentCheck';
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

// Terms the player accepted before this app's.
const EARLIER = '2026-10-03';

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

const signedIn = (consent: boolean | string): Answer => ({
	status: 200,
	body: { session: sessionToken(consent), user: USER },
});

/** Lets pending work run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * A device that keeps a session, without the terms unless `saved` says otherwise, a server that
 * answers each path's calls with the answers queued for it ('offline' when it can't be reached),
 * and asking for the terms, with every state it goes through, "We updated the terms" as 'changed',
 * and every path called.
 */
function setup(saved: string = sessionToken(false)) {
	const queues = new Map<string, (Answer | 'offline')[]>();
	const calls: string[] = [];
	const fetch: Fetch = async (path) => {
		calls.push(path);
		const next = queues.get(path)?.shift() ?? { status: 599, body: { error: 'unscripted' } };
		if (next === 'offline') throw new TypeError('Failed to fetch');
		return {
			status: next.status,
			text: async () => (next.body === undefined ? '' : JSON.stringify(next.body)),
		};
	};
	let kept: string | undefined = saved;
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
	const consent = createSessionConsent({ session });
	const states: (SessionConsentState['kind'] | 'changed')[] = [];
	consent.subscribe((state) =>
		states.push(state.kind === 'terms' && state.changed ? 'changed' : state.kind),
	);
	return {
		session,
		consent,
		states,
		calls,
		answer(path: string, ...answers: (Answer | 'offline')[]) {
			queues.set(path, [...(queues.get(path) ?? []), ...answers]);
		},
	};
}

const REFRESH = '/api/auth/refresh';

describe('checkConsentAfterStart', () => {
	it('asks once the start is over, where the player signs in on an entry', async () => {
		const { session, consent, states, answer } = setup();
		answer(REFRESH, signedIn(false));
		checkConsentAfterStart({
			consent,
			started: session.start(),
			signIn: undefined,
			ask: 'ask',
		});
		await settle();
		expect(states).toEqual(['idle', 'terms']);
	});

	it('renews a session that accepted earlier terms first, then asks once, saying they changed', async () => {
		const { session, consent, states, calls, answer } = setup(sessionToken(EARLIER));
		answer(REFRESH, signedIn(EARLIER));
		checkConsentAfterStart({
			consent,
			started: session.start(),
			signIn: undefined,
			ask: 'ask',
		});
		expect(states).toEqual(['idle']);
		await settle();
		expect(calls).toEqual([REFRESH]);
		expect(states).toEqual(['idle', 'changed']);
	});

	it('asks nothing where the renewal carries the terms, accepted on another device', async () => {
		const { session, consent, states, answer } = setup(sessionToken(EARLIER));
		answer(REFRESH, signedIn(true));
		checkConsentAfterStart({
			consent,
			started: session.start(),
			signIn: undefined,
			ask: 'ask',
		});
		await settle();
		expect(session.state?.consent).toBe(true);
		expect(states).toEqual(['idle']);
	});

	it('only reminds where the sign-in came back to the account screen', async () => {
		const { session, consent, states, answer } = setup();
		answer(REFRESH, signedIn(false));
		checkConsentAfterStart({
			consent,
			started: session.start(),
			signIn: undefined,
			ask: 'remind',
		});
		await settle();
		expect(states).toEqual(['idle', 'notNow']);
	});

	it('asks once the Activity’s sign-in first has the player in, a retry after a failed start included', async () => {
		const { session, consent, states, answer } = setup();
		const codes: Authorization[] = [];
		const signIn = createActivitySignIn({
			session,
			platform: {
				authorize: async () => codes.shift() ?? Promise.reject(new Error('no code')),
				account: UNAVAILABLE,
			},
			arrival: { platform: 'discord' },
			onMaintenance: () => {},
		});
		answer(REFRESH, 'offline', signedIn(false));
		const started = Promise.all([session.start().catch(() => {}), signIn.start()]);
		checkConsentAfterStart({ consent, started, signIn, ask: 'ask' });
		await started;
		await settle();
		expect(signIn.state.kind).toBe('failed');
		expect(states).toEqual(['idle']);

		await signIn.retry();
		await settle();
		expect(signIn.state.kind).toBe('in');
		expect(states).toEqual(['idle', 'terms']);

		// Once per page load: a later sign-in asks nothing more.
		consent.notNow();
		session.logOut();
		codes.push({ kind: 'code', code: 'discord-code' });
		// Discord's own token comes along, which the app never reads.
		answer('/api/auth/discord', {
			status: 200,
			body: { session: sessionToken(false), user: USER, discordAccessToken: 'discord-token' },
		});
		await signIn.retry();
		await settle();
		expect(signIn.state.kind).toBe('in');
		expect(states).toEqual(['idle', 'terms', 'notNow', 'idle']);
	});

	it('asks once, saying the terms changed, after an Activity sign-in that carries earlier ones', async () => {
		const { session, consent, states, calls, answer } = setup();
		session.logOut();
		const signIn = createActivitySignIn({
			session,
			platform: {
				authorize: async () => ({ kind: 'code', code: 'discord-code' }),
				account: UNAVAILABLE,
			},
			arrival: { platform: 'discord' },
			onMaintenance: () => {},
		});
		answer('/api/auth/discord', {
			status: 200,
			body: { session: sessionToken(EARLIER), user: USER, discordAccessToken: 'discord-token' },
		});
		const started = Promise.all([session.start().catch(() => {}), signIn.start()]);
		checkConsentAfterStart({ consent, started, signIn, ask: 'ask' });
		await started;
		await settle();
		expect(signIn.state.kind).toBe('in');
		expect(calls).toEqual(['/api/auth/discord']);
		expect(states).toEqual(['idle', 'changed']);
	});

	it('asks nothing in the Activity until its sign-in has the player in', async () => {
		const { session, consent, states, answer } = setup();
		const signIn = createActivitySignIn({
			session,
			platform: { authorize: () => Promise.reject(new Error('no code')), account: UNAVAILABLE },
			arrival: { platform: 'discord' },
			onMaintenance: () => {},
		});
		answer(REFRESH, { status: 500, body: { error: 'internal' } });
		const started = Promise.all([session.start().catch(() => {}), signIn.start()]);
		checkConsentAfterStart({ consent, started, signIn, ask: 'ask' });
		await started;
		await settle();
		expect(signIn.state.kind).toBe('failed');
		expect(session.state?.consent).toBe(false);
		expect(states).toEqual(['idle']);
	});
});
