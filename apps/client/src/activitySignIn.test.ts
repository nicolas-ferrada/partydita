import {
	createApiClient,
	createSession,
	UNAVAILABLE,
	type Authorization,
	type Fetch,
	type SessionStore,
} from '@partydita/core';
import { CONSENT_VERSION, type Arrival, type PublicUser } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createActivitySignIn, type SignInState } from './activitySignIn';
import type { Step } from './maintenance';

const USER: PublicUser = {
	id: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
	name: 'Luna',
	kind: 'user',
	avatar: null,
	character: null,
	level: 3,
};

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

let issued = 0;

/** A new session token, unlike any other, carrying the consent as the server's does. */
function sessionToken(): string {
	issued += 1;
	const claims = {
		aud: 'session',
		sub: USER.id,
		name: USER.name,
		kind: USER.kind,
		did: '80351110224678912',
		consent: CONSENT_VERSION,
		exp: 1_784_000_000,
	};
	return `${base64url('{"alg":"HS256"}')}.${base64url(JSON.stringify(claims))}.c2ln${issued}`;
}

// Discord's own token, which a sign-in answers along with the session.
const DISCORD_TOKEN = 'discord-access-token';
const PENDING = 'pending-sign-in-token';

// Where the player plays, and the source of the link that launched the Activity.
const ARRIVAL: Arrival = { platform: 'discord-mobile', from: 'streamer' };

/** What "Accept" sends for the pending sign-in `pending`. */
const acceptance = (pending: string) => ({
	pending,
	consent: CONSENT_VERSION,
	platform: 'discord-mobile',
	from: 'streamer',
});

const SIGN_IN = '/api/auth/discord';
const PENDING_ACCEPT = '/api/auth/pending';
const REFRESH = '/api/auth/refresh';

interface Answer {
	readonly status: number;
	readonly body?: unknown;
}

const signedIn = (session: string): Answer => ({
	status: 200,
	body: { session, user: USER, discordAccessToken: DISCORD_TOKEN },
});
const accepted = (session: string): Answer => ({ status: 200, body: { session, user: USER } });
const failed = (status: number, error: string, more: object = {}): Answer => ({
	status,
	body: { error, ...more },
});
const termsRequired = failed(409, 'consent_required', { pending: PENDING });

const CODE = (code: string): Authorization => ({ kind: 'code', code });
const DECLINED: Authorization = { kind: 'declined' };

/** Lets pending work run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * The sign-in on a device that keeps `saved`, with a server that answers each path's calls with
 * the answers queued for it, and a platform whose authorize() settles with the authorizations
 * queued for it, or rejects when none is left. It records the calls, each body, each token the
 * device was given to keep, every state, and each step reported for the maintenance screen. Where
 * the platform opens the player's account (`opens`), it records each token it's handed for it.
 */
function setup(saved?: string, { opens = false }: { readonly opens?: boolean } = {}) {
	const calls: {
		readonly path: string;
		readonly body: unknown;
		readonly session: string | undefined;
	}[] = [];
	const queues = new Map<string, (Answer | 'offline')[]>();
	const fetch: Fetch = async (path, request) => {
		calls.push({
			path,
			body: request.body === undefined ? undefined : JSON.parse(request.body),
			session: request.headers.Authorization?.replace(/^Bearer /, ''),
		});
		const next = queues.get(path)?.shift() ?? failed(599, 'unscripted');
		if (next === 'offline') throw new TypeError('Failed to fetch');
		return {
			status: next.status,
			text: async () => (next.body === undefined ? '' : JSON.stringify(next.body)),
		};
	};
	let kept = saved;
	const keptTokens: string[] = [];
	const device: SessionStore = {
		savedSession: () => kept,
		saveSession: (token) => {
			kept = token;
			keptTokens.push(token);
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
	const authorizations: Authorization[] = [];
	let authorized = 0;
	const steps: Step[] = [];
	const handed: string[] = [];
	const signIn = createActivitySignIn({
		session,
		platform: {
			authorize: async () => {
				authorized += 1;
				const next = authorizations.shift();
				if (!next) throw new Error('The SDK never got ready');
				return next;
			},
			account: opens
				? { available: true, authenticate: (token) => void handed.push(token) }
				: UNAVAILABLE,
		},
		arrival: ARRIVAL,
		onMaintenance: (step) => steps.push(step),
	});
	const states: SignInState[] = [];
	signIn.subscribe((state) => states.push(state));
	return {
		session,
		signIn,
		states,
		steps,
		/** Queues answers for `path`'s next calls: 'offline' when the server can't be reached. */
		answer(path: string, ...answers: (Answer | 'offline')[]) {
			queues.set(path, [...(queues.get(path) ?? []), ...answers]);
		},
		/** Queues what the platform's next authorize() calls settle with. */
		authorize(...next: Authorization[]) {
			authorizations.push(...next);
		},
		authorized: () => authorized,
		callsTo: (path: string) => calls.filter((call) => call.path === path),
		calls,
		kept: () => kept,
		keptTokens,
		/** The platform's tokens it was handed for the player's account. */
		handed,
	};
}

describe('signing in at the Activity’s start', () => {
	it('asks the platform for a code and signs in with it, where the device keeps no session', async () => {
		const token = sessionToken();
		const flow = setup();
		flow.authorize(CODE('the-code'));
		flow.answer(SIGN_IN, signedIn(token));
		await flow.signIn.start();
		expect(flow.callsTo(SIGN_IN)).toEqual([{ path: SIGN_IN, body: { code: 'the-code' } }]);
		expect(flow.signIn.state).toEqual({ kind: 'in' });
		expect(flow.states.map((state) => state.kind)).toEqual(['signingIn', 'in']);
		expect(flow.session.state?.user).toEqual(USER);
	});

	it('keeps only the session: Discord’s token is never stored', async () => {
		const token = sessionToken();
		const flow = setup();
		flow.authorize(CODE('the-code'));
		flow.answer(SIGN_IN, signedIn(token));
		await flow.signIn.start();
		expect(flow.keptTokens).toEqual([token]);
		expect(flow.kept()).toBe(token);
		expect(JSON.stringify([flow.keptTokens, flow.states, flow.session.state])).not.toContain(
			DISCORD_TOKEN,
		);
	});

	it('renews a session the device keeps, and waits for it, without asking the platform', async () => {
		const old = sessionToken();
		const next = sessionToken();
		const flow = setup(old);
		flow.answer(REFRESH, accepted(next));
		const started = flow.signIn.start();
		expect(flow.signIn.state).toEqual({ kind: 'signingIn' });
		await started;
		expect(flow.signIn.state).toEqual({ kind: 'in' });
		expect(flow.calls).toEqual([{ path: REFRESH, body: undefined, session: old }]);
		expect(flow.authorized()).toBe(0);
		expect(flow.kept()).toBe(next);
	});

	it('signs in anew when the server says the kept session is dead', async () => {
		const flow = setup(sessionToken());
		flow.answer(REFRESH, failed(401, 'session_expired'));
		flow.authorize(CODE('the-code'));
		const token = sessionToken();
		flow.answer(SIGN_IN, signedIn(token));
		await flow.signIn.start();
		expect(flow.signIn.state).toEqual({ kind: 'in' });
		expect(flow.callsTo(SIGN_IN)).toHaveLength(1);
		expect(flow.kept()).toBe(token);
	});

	it('starts once, however often it’s asked', async () => {
		const flow = setup();
		flow.authorize(CODE('the-code'));
		flow.answer(SIGN_IN, signedIn(sessionToken()));
		expect(flow.signIn.start()).toBe(flow.signIn.start());
		await flow.signIn.start();
		expect(flow.authorized()).toBe(1);
	});

	it('asks for a second code when Discord refused the first, and never a third', async () => {
		const once = setup();
		once.authorize(CODE('old-code'), CODE('new-code'));
		once.answer(SIGN_IN, failed(502, 'discord_exchange_failed'), signedIn(sessionToken()));
		await once.signIn.start();
		expect(once.signIn.state).toEqual({ kind: 'in' });
		expect(once.callsTo(SIGN_IN).map((call) => call.body)).toEqual([
			{ code: 'old-code' },
			{ code: 'new-code' },
		]);

		const twice = setup();
		twice.authorize(CODE('old-code'), CODE('new-code'), CODE('third-code'));
		twice.answer(
			SIGN_IN,
			failed(502, 'discord_exchange_failed'),
			failed(502, 'discord_exchange_failed'),
		);
		await twice.signIn.start();
		expect(twice.signIn.state).toEqual({ kind: 'failed', text: 'signIn.failed' });
		expect(twice.authorized()).toBe(2);
		expect(twice.callsTo(SIGN_IN)).toHaveLength(2);
	});
});

describe('an account that hasn’t accepted the terms', () => {
	it('waits on "Before you play", keeping the pending sign-in only in memory', async () => {
		const flow = setup();
		flow.authorize(CODE('the-code'));
		flow.answer(SIGN_IN, termsRequired);
		await flow.signIn.start();
		expect(flow.signIn.state).toEqual({ kind: 'terms' });
		expect(flow.keptTokens).toEqual([]);
		expect(JSON.stringify(flow.states)).not.toContain(PENDING);
		expect(flow.session.state).toBeNull();
	});

	it('is signed in once the player accepts, with the pending sign-in, this version’s terms, where they play and the link’s source', async () => {
		const flow = setup();
		flow.authorize(CODE('the-code'));
		flow.answer(SIGN_IN, termsRequired);
		await flow.signIn.start();
		const token = sessionToken();
		flow.answer(PENDING_ACCEPT, accepted(token));
		await expect(flow.signIn.accept()).resolves.toEqual({ kind: 'in' });
		expect(flow.callsTo(PENDING_ACCEPT)).toEqual([
			{ path: PENDING_ACCEPT, body: acceptance(PENDING) },
		]);
		expect(flow.signIn.state).toEqual({ kind: 'in' });
		expect(flow.kept()).toBe(token);
	});

	it('signs in again when the pending sign-in ran out before the player accepted', async () => {
		const flow = setup();
		flow.authorize(CODE('first-code'), CODE('second-code'));
		flow.answer(SIGN_IN, termsRequired, termsRequired);
		await flow.signIn.start();
		flow.answer(PENDING_ACCEPT, failed(401, 'login_expired'));
		await expect(flow.signIn.accept()).resolves.toEqual({ kind: 'expired' });
		await settle();
		expect(flow.authorized()).toBe(2);
		expect(flow.signIn.state).toEqual({ kind: 'terms' });
	});

	it('stays on "Before you play" when accepting fails, for the player to press again', async () => {
		const flow = setup();
		flow.authorize(CODE('the-code'));
		flow.answer(SIGN_IN, termsRequired);
		await flow.signIn.start();
		flow.answer(PENDING_ACCEPT, failed(409, 'consent_outdated'), 'offline');
		await expect(flow.signIn.accept()).resolves.toEqual({ kind: 'outdated' });
		await expect(flow.signIn.accept()).resolves.toEqual({
			kind: 'note',
			text: 'failure.offline',
			retry: true,
		});
		expect(flow.signIn.state).toEqual({ kind: 'terms' });
		expect(flow.callsTo(PENDING_ACCEPT).map((call) => call.body)).toEqual([
			acceptance(PENDING),
			acceptance(PENDING),
		]);
	});

	it('drops the pending sign-in on "Not now", and a press shows the terms again', async () => {
		const flow = setup();
		flow.authorize(CODE('first-code'), CODE('second-code'));
		flow.answer(SIGN_IN, termsRequired, failed(409, 'consent_required', { pending: 'newer' }));
		await flow.signIn.start();
		flow.signIn.notNow();
		expect(flow.signIn.state).toEqual({ kind: 'notNow' });
		await expect(flow.signIn.accept()).resolves.toEqual({ kind: 'expired' });
		expect(flow.callsTo(PENDING_ACCEPT)).toEqual([]);
		await flow.signIn.retry();
		expect(flow.signIn.state).toEqual({ kind: 'terms' });
		flow.answer(PENDING_ACCEPT, accepted(sessionToken()));
		await flow.signIn.accept();
		expect(flow.callsTo(PENDING_ACCEPT).map((call) => call.body)).toEqual([acceptance('newer')]);
	});
});

describe('a sign-in that fails', () => {
	it('says the player declined in the platform’s dialog, and tries again on a press', async () => {
		const flow = setup();
		flow.authorize(DECLINED, CODE('the-code'));
		flow.answer(SIGN_IN, signedIn(sessionToken()));
		await flow.signIn.start();
		expect(flow.signIn.state).toEqual({ kind: 'failed', text: 'signIn.declined' });
		expect(flow.calls).toEqual([]);
		await flow.signIn.retry();
		expect(flow.signIn.state).toEqual({ kind: 'in' });
	});

	it('says why for each of the sign-in’s own codes', async () => {
		const cases: [Answer | 'offline', string][] = [
			[failed(502, 'discord_rate_limited'), 'signIn.rateLimited'],
			[failed(502, 'discord_user_failed'), 'signIn.failed'],
			[failed(500, 'profile_failed'), 'signIn.failed'],
			[failed(503, 'discord_not_configured'), 'failure.unexpected'],
			[failed(400, 'bad_code'), 'failure.unexpected'],
			[failed(409, 'consent_required'), 'failure.unexpected'],
			[failed(500, 'internal'), 'failure.unexpected'],
			[failed(429, 'too_many_logins'), 'failure.wait'],
			['offline', 'failure.offline'],
		];
		for (const [answer, text] of cases) {
			const flow = setup();
			flow.authorize(CODE('the-code'));
			flow.answer(SIGN_IN, answer);
			await flow.signIn.start();
			expect(flow.signIn.state, text).toEqual({ kind: 'failed', text });
			expect(flow.authorized()).toBe(1);
			expect(flow.keptTokens).toEqual([]);
		}
	});

	it('says something went wrong when the platform can’t ask, without calling the server', async () => {
		const flow = setup();
		await flow.signIn.start();
		expect(flow.signIn.state).toEqual({ kind: 'failed', text: 'failure.unexpected' });
		expect(flow.calls).toEqual([]);
	});

	it('renews the kept session again on a press when its renewal couldn’t tell', async () => {
		const old = sessionToken();
		const flow = setup(old);
		flow.answer(REFRESH, failed(500, 'internal'), accepted(sessionToken()));
		await flow.signIn.start();
		expect(flow.signIn.state).toEqual({ kind: 'failed', text: 'failure.unexpected' });
		await flow.signIn.retry();
		expect(flow.signIn.state).toEqual({ kind: 'in' });
		expect(flow.callsTo(REFRESH)).toHaveLength(2);
		expect(flow.authorized()).toBe(0);
	});

	it('shows the maintenance screen, whose "Try again" signs in again', async () => {
		const flow = setup();
		flow.authorize(CODE('first-code'), CODE('second-code'));
		flow.answer(SIGN_IN, failed(503, 'maintenance'), signedIn(sessionToken()));
		await flow.signIn.start();
		expect(flow.steps).toHaveLength(1);
		await flow.steps[0]?.();
		expect(flow.signIn.state).toEqual({ kind: 'in' });
	});

	it('does nothing on a press while a sign-in is on its way', async () => {
		const flow = setup();
		flow.authorize(DECLINED, CODE('the-code'));
		flow.answer(SIGN_IN, signedIn(sessionToken()));
		await flow.signIn.start();
		const first = flow.signIn.retry();
		const second = flow.signIn.retry();
		await Promise.all([first, second]);
		expect(flow.authorized()).toBe(2);
		expect(flow.callsTo(SIGN_IN)).toHaveLength(1);
	});
});

describe('a session forgotten after the start', () => {
	it('leaves the player signed out until a press signs them in again', async () => {
		const flow = setup();
		flow.authorize(CODE('first-code'), CODE('second-code'));
		flow.answer(SIGN_IN, signedIn(sessionToken()), signedIn(sessionToken()));
		await flow.signIn.start();
		flow.session.logOut();
		expect(flow.signIn.state).toEqual({ kind: 'out' });
		expect(flow.authorized()).toBe(1);
		await flow.signIn.retry();
		expect(flow.signIn.state).toEqual({ kind: 'in' });
	});
});

describe('the player’s account on the platform', () => {
	it('hands the platform its token from a sign-in by code, and signs in no more', async () => {
		const flow = setup(undefined, { opens: true });
		flow.authorize(CODE('the-code'));
		flow.answer(SIGN_IN, signedIn(sessionToken()));
		await flow.signIn.start();
		await settle();
		expect(flow.handed).toEqual([DISCORD_TOKEN]);
		expect(flow.authorized()).toBe(1);
		expect(flow.callsTo(SIGN_IN)).toHaveLength(1);
	});

	it('fetches the token by one more sign-in by code after a renewal, quietly', async () => {
		const renewed = sessionToken();
		const fetched = sessionToken();
		const flow = setup(sessionToken(), { opens: true });
		flow.answer(REFRESH, accepted(renewed));
		flow.authorize(CODE('the-code'));
		flow.answer(SIGN_IN, signedIn(fetched));
		await flow.signIn.start();
		expect(flow.signIn.state).toEqual({ kind: 'in' });
		await settle();
		expect(flow.handed).toEqual([DISCORD_TOKEN]);
		expect(flow.calls.map((call) => call.path)).toEqual([REFRESH, SIGN_IN]);
		expect(flow.callsTo(SIGN_IN)[0]?.body).toEqual({ code: 'the-code' });
		expect(flow.kept()).toBe(fetched);
		expect(flow.states.map((state) => state.kind)).toEqual(['signingIn', 'in']);
	});

	it('fetches it once the player accepts the terms, whose answer has none', async () => {
		const flow = setup(undefined, { opens: true });
		flow.authorize(CODE('first-code'), CODE('second-code'));
		flow.answer(SIGN_IN, termsRequired, signedIn(sessionToken()));
		await flow.signIn.start();
		flow.answer(PENDING_ACCEPT, accepted(sessionToken()));
		await expect(flow.signIn.accept()).resolves.toEqual({ kind: 'in' });
		await settle();
		expect(flow.handed).toEqual([DISCORD_TOKEN]);
		expect(flow.callsTo(SIGN_IN).map((call) => call.body)).toEqual([
			{ code: 'first-code' },
			{ code: 'second-code' },
		]);
		expect(flow.signIn.state).toEqual({ kind: 'in' });
	});

	it('changes nothing on screen when fetching it fails, whatever the failure', async () => {
		const cases: [string, Authorization | undefined, Answer | 'offline' | undefined][] = [
			['declined', DECLINED, undefined],
			['no platform', undefined, undefined],
			['maintenance', CODE('the-code'), failed(503, 'maintenance')],
			['terms', CODE('the-code'), termsRequired],
			['rate limited', CODE('the-code'), failed(502, 'discord_rate_limited')],
			['offline', CODE('the-code'), 'offline'],
		];
		for (const [name, authorization, answer] of cases) {
			const renewed = sessionToken();
			const flow = setup(sessionToken(), { opens: true });
			flow.answer(REFRESH, accepted(renewed));
			if (authorization) flow.authorize(authorization);
			if (answer) flow.answer(SIGN_IN, answer);
			await flow.signIn.start();
			await settle();
			expect(flow.signIn.state, name).toEqual({ kind: 'in' });
			expect(
				flow.states.map((state) => state.kind),
				name,
			).toEqual(['signingIn', 'in']);
			expect(flow.steps, name).toEqual([]);
			expect(flow.handed, name).toEqual([]);
			expect(flow.kept(), name).toBe(renewed);
			expect(flow.authorized(), name).toBe(1);
		}
	});

	it('fetches nothing where the platform opens no account', async () => {
		const flow = setup(sessionToken());
		flow.answer(REFRESH, accepted(sessionToken()));
		flow.authorize(CODE('the-code'));
		await flow.signIn.start();
		await settle();
		expect(flow.authorized()).toBe(0);
		expect(flow.callsTo(SIGN_IN)).toEqual([]);
	});
});
