import {
	createApiClient,
	createSession,
	type Fetch,
	type SessionStore,
	type SignInRedirect,
} from '@partydita/core';
import {
	CONSENT_VERSION,
	LOGIN_ERROR_CODES,
	type AccountKind,
	type LoginReturn,
	type PublicUser,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { Step } from './maintenance';
import { createWebSignIn, type WebSignInState } from './webSignIn';

const GUEST: PublicUser = {
	id: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
	name: 'Dancing Taco',
	kind: 'guest',
	avatar: null,
	character: null,
	level: 1,
};

const USER: PublicUser = { ...GUEST, name: 'Luna', kind: 'user', level: 3 };

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

let issued = 0;

/** A new session token of a `kind` of account, unlike any other, carrying the consent. */
function sessionToken(kind: AccountKind): string {
	issued += 1;
	const claims = {
		aud: 'session',
		sub: GUEST.id,
		name: kind === 'guest' ? GUEST.name : USER.name,
		kind,
		consent: CONSENT_VERSION,
		exp: 1_784_000_000,
	};
	return `${base64url('{"alg":"HS256"}')}.${base64url(JSON.stringify(claims))}.c2ln${issued}`;
}

const DISCORD_START = '/api/auth/discord/start';
const GOOGLE_START = '/api/auth/google/start';
const HANDOFF = '/api/auth/handoff';
const PENDING_ACCEPT = '/api/auth/pending';
const PENDING_CANCEL = '/api/auth/pending/cancel';
const REFRESH = '/api/auth/refresh';

const PROVIDER_URL = 'https://discord.com/oauth2/authorize?client_id=1&state=s';

interface Answer {
	readonly status: number;
	readonly body?: unknown;
}

const redirectTo = (url: string): Answer => ({ status: 200, body: { url } });
const signedIn = (session: string, user: PublicUser = USER): Answer => ({
	status: 200,
	body: { session, user },
});
const failed = (status: number, error: string): Answer => ({ status, body: { error } });
const NO_CONTENT: Answer = { status: 204 };

/**
 * The sign-in on a device that keeps `saved`, on a page that came back from a sign-in as `back`
 * says, with a server that answers each path's calls with the answers queued for it. It records
 * the calls, each body and session sent, where the page was sent, every state, and each step
 * reported for the maintenance screen.
 */
function setup({ saved, back }: { saved?: string; back?: LoginReturn } = {}) {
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
	const sentTo: string[] = [];
	let taken = 0;
	const redirect: SignInRedirect = {
		go: (url) => void sentTo.push(url),
		takeReturn: () => {
			taken += 1;
			return taken === 1 ? back : undefined;
		},
	};
	const steps: Step[] = [];
	const webSignIn = createWebSignIn({
		session,
		redirect,
		arrival: { platform: 'android', from: 'bio' },
		onMaintenance: (step) => steps.push(step),
	});
	const states: WebSignInState[] = [];
	webSignIn.subscribe((state) => states.push(state));
	return {
		session,
		webSignIn,
		states,
		steps,
		sentTo,
		taken: () => taken,
		/** Queues answers for `path`'s next calls: 'offline' when the server can't be reached. */
		answer(path: string, ...answers: (Answer | 'offline')[]) {
			queues.set(path, [...(queues.get(path) ?? []), ...answers]);
		},
		callsTo: (path: string) => calls.filter((call) => call.path === path),
		calls,
		kept: () => kept,
	};
}

describe('starting a sign-in', () => {
	it('sends the whole page to the provider, with no session where the device has none', async () => {
		const flow = setup();
		flow.answer(DISCORD_START, redirectTo(PROVIDER_URL));
		await expect(flow.webSignIn.signInWith('discord')).resolves.toEqual({ kind: 'leaving' });
		expect(flow.calls).toEqual([{ path: DISCORD_START, body: {}, session: undefined }]);
		expect(flow.sentTo).toEqual([PROVIDER_URL]);
	});

	it('starts with each provider at its own path', async () => {
		const flow = setup();
		flow.answer(GOOGLE_START, redirectTo('https://accounts.google.com/o/oauth2/v2/auth?x=1'));
		await flow.webSignIn.signInWith('google');
		expect(flow.calls.map((call) => call.path)).toEqual([GOOGLE_START]);
		expect(flow.sentTo).toEqual(['https://accounts.google.com/o/oauth2/v2/auth?x=1']);
	});

	it('sends a guest’s session along, so that the guest becomes the account or merges into it', async () => {
		const guest = sessionToken('guest');
		const flow = setup({ saved: guest });
		flow.answer(DISCORD_START, redirectTo(PROVIDER_URL));
		await flow.webSignIn.signInWith('discord');
		expect(flow.calls).toEqual([{ path: DISCORD_START, body: {}, session: guest }]);
	});

	it('links with the account’s session, coming back where it says', async () => {
		const user = sessionToken('user');
		const flow = setup({ saved: user });
		flow.answer(GOOGLE_START, redirectTo(PROVIDER_URL));
		await flow.webSignIn.signInWith('google', { intent: 'link', open: 'account' });
		expect(flow.calls).toEqual([
			{ path: GOOGLE_START, body: { intent: 'link', open: 'account' }, session: user },
		]);
		expect(flow.sentTo).toEqual([PROVIDER_URL]);
	});

	it('renews a session the server says no longer works, and starts once more with it', async () => {
		const old = sessionToken('guest');
		const renewed = sessionToken('guest');
		const flow = setup({ saved: old });
		flow.answer(DISCORD_START, failed(401, 'unauthorized'), redirectTo(PROVIDER_URL));
		flow.answer(REFRESH, signedIn(renewed, GUEST));
		await expect(flow.webSignIn.signInWith('discord')).resolves.toEqual({ kind: 'leaving' });
		expect(flow.calls.map(({ path, session }) => [path, session])).toEqual([
			[DISCORD_START, old],
			[REFRESH, old],
			[DISCORD_START, renewed],
		]);
		expect(flow.kept()).toBe(renewed);
		expect(flow.sentTo).toEqual([PROVIDER_URL]);
	});

	it('forgets a dead session, and starts once more without it', async () => {
		const old = sessionToken('guest');
		const flow = setup({ saved: old });
		flow.answer(DISCORD_START, failed(401, 'unauthorized'), redirectTo(PROVIDER_URL));
		flow.answer(REFRESH, failed(401, 'session_revoked'));
		await expect(flow.webSignIn.signInWith('discord')).resolves.toEqual({ kind: 'leaving' });
		expect(flow.callsTo(DISCORD_START).map((call) => call.session)).toEqual([old, undefined]);
		expect(flow.kept()).toBeUndefined();
		expect(flow.session.state).toBeNull();
	});

	it('starts once more at most', async () => {
		const flow = setup({ saved: sessionToken('guest') });
		flow.answer(DISCORD_START, failed(401, 'unauthorized'), failed(401, 'unauthorized'));
		flow.answer(REFRESH, signedIn(sessionToken('guest'), GUEST));
		await expect(flow.webSignIn.signInWith('discord')).resolves.toEqual({
			kind: 'refused',
			text: 'failure.unexpected',
		});
		expect(flow.callsTo(DISCORD_START)).toHaveLength(2);
		expect(flow.callsTo(REFRESH)).toHaveLength(1);
		expect(flow.sentTo).toEqual([]);
	});

	it('says why the server won’t start it', async () => {
		const cases: [Answer | 'offline', object][] = [
			[failed(503, 'google_not_configured'), { kind: 'refused', text: 'signIn.googleUnavailable' }],
			[failed(400, 'link_needs_account'), { kind: 'refused', text: 'failure.unexpected' }],
			[failed(401, 'unauthorized'), { kind: 'refused', text: 'failure.unexpected' }],
			[failed(503, 'maintenance'), { kind: 'maintenance' }],
			[failed(429, 'too_many_logins'), { kind: 'note', text: 'failure.wait', retry: false }],
			[failed(500, 'internal'), { kind: 'note', text: 'failure.unexpected', retry: true }],
			['offline', { kind: 'note', text: 'failure.offline', retry: true }],
			// The page is never sent anywhere but to an https address.
			[
				redirectTo('javascript:alert(1)'),
				{ kind: 'note', text: 'failure.unexpected', retry: true },
			],
		];
		for (const [answer, departure] of cases) {
			const flow = setup();
			flow.answer(GOOGLE_START, answer);
			await expect(flow.webSignIn.signInWith('google')).resolves.toEqual(departure);
			expect(flow.calls).toHaveLength(1);
			expect(flow.sentTo).toEqual([]);
			expect(flow.webSignIn.state).toEqual({ kind: 'idle' });
		}
	});

	it('clears what the last sign-in said', async () => {
		const flow = setup({ back: { outcome: { kind: 'failed', error: 'login_expired' } } });
		await flow.webSignIn.start();
		expect(flow.webSignIn.state).toEqual({ kind: 'failed', text: 'signIn.expired' });
		flow.answer(DISCORD_START, 'offline');
		await flow.webSignIn.signInWith('discord');
		expect(flow.webSignIn.state).toEqual({ kind: 'idle' });
	});
});

describe('coming back signed in', () => {
	it('picks up the session the sign-in left, and keeps it', async () => {
		const token = sessionToken('user');
		const flow = setup({ back: { outcome: { kind: 'signed-in' } } });
		flow.answer(HANDOFF, signedIn(token));
		const started = flow.webSignIn.start();
		expect(flow.webSignIn.state).toEqual({ kind: 'signingIn' });
		await started;
		expect(flow.calls).toEqual([{ path: HANDOFF, body: undefined, session: undefined }]);
		expect(flow.states.map((state) => state.kind)).toEqual(['idle', 'signingIn', 'idle']);
		expect(flow.session.state?.user).toEqual(USER);
		expect(flow.kept()).toBe(token);
	});

	it('replaces the guest’s session with the account’s', async () => {
		const guest = sessionToken('guest');
		const account = sessionToken('user');
		const flow = setup({ saved: guest, back: { outcome: { kind: 'signed-in' } } });
		flow.answer(HANDOFF, signedIn(account));
		await flow.webSignIn.start();
		expect(flow.callsTo(HANDOFF).map((call) => call.session)).toEqual([undefined]);
		expect(flow.kept()).toBe(account);
		expect(flow.session.state?.user).toEqual(USER);
	});

	it('says the sign-in ran out when there’s nothing to pick up, and says nothing on a reload', async () => {
		const flow = setup({ back: { outcome: { kind: 'signed-in' } } });
		flow.answer(HANDOFF, failed(401, 'login_expired'));
		await flow.webSignIn.start();
		expect(flow.webSignIn.state).toEqual({ kind: 'failed', text: 'signIn.expired' });
		expect(flow.session.state).toBeNull();

		// The page read its return once, and removed it from the address.
		const reloaded = setup();
		await reloaded.webSignIn.start();
		expect(reloaded.webSignIn.state).toEqual({ kind: 'idle' });
		expect(reloaded.calls).toEqual([]);
	});

	it('offers "Try again" when picking it up fails with no connection or something unexpected', async () => {
		const cases: [Answer | 'offline', string][] = [
			['offline', 'failure.offline'],
			[failed(500, 'internal'), 'failure.unexpected'],
		];
		for (const [answer, text] of cases) {
			const flow = setup({ back: { outcome: { kind: 'signed-in' } } });
			flow.answer(HANDOFF, answer);
			await flow.webSignIn.start();
			expect(flow.webSignIn.state, text).toEqual({ kind: 'failed', text, retry: true });
		}
	});

	it('offers no "Try again" when there’s nothing left to pick up, or it asks to wait', async () => {
		const cases: [Answer, string][] = [
			[failed(401, 'login_expired'), 'signIn.expired'],
			[failed(429, 'too_many_requests'), 'failure.wait'],
		];
		for (const [answer, text] of cases) {
			const flow = setup({ back: { outcome: { kind: 'signed-in' } } });
			flow.answer(HANDOFF, answer, signedIn(sessionToken('user')));
			await flow.webSignIn.start();
			expect(flow.webSignIn.state, text).toEqual({ kind: 'failed', text });
			await flow.webSignIn.pickUpAgain();
			expect(flow.callsTo(HANDOFF), text).toHaveLength(1);
			expect(flow.webSignIn.state, text).toEqual({ kind: 'failed', text });
		}
	});

	it('picks the session up again on "Try again", one try per press', async () => {
		const token = sessionToken('user');
		const flow = setup({ back: { outcome: { kind: 'signed-in' } } });
		flow.answer(HANDOFF, 'offline', 'offline', signedIn(token));
		await flow.webSignIn.start();
		await flow.webSignIn.pickUpAgain();
		expect(flow.callsTo(HANDOFF)).toHaveLength(2);
		expect(flow.webSignIn.state).toEqual({ kind: 'failed', text: 'failure.offline', retry: true });
		// A press while another is on its way sends nothing.
		const pressed = flow.webSignIn.pickUpAgain();
		await flow.webSignIn.pickUpAgain();
		await pressed;
		expect(flow.callsTo(HANDOFF)).toHaveLength(3);
		expect(flow.states.map((state) => state.kind)).toEqual([
			'idle',
			'signingIn',
			'failed',
			'signingIn',
			'failed',
			'signingIn',
			'idle',
		]);
		expect(flow.session.state?.user).toEqual(USER);
		expect(flow.kept()).toBe(token);
	});

	it('picks nothing up again without a press', async () => {
		const flow = setup({ back: { outcome: { kind: 'signed-in' } } });
		flow.answer(HANDOFF, 'offline', signedIn(sessionToken('user')));
		await flow.webSignIn.start();
		await flow.webSignIn.start();
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(flow.callsTo(HANDOFF)).toHaveLength(1);
		expect(flow.webSignIn.state).toEqual({ kind: 'failed', text: 'failure.offline', retry: true });
		expect(flow.session.state).toBeNull();
	});

	it('shows the maintenance screen, whose "Try again" picks the session up again', async () => {
		const flow = setup({ back: { outcome: { kind: 'signed-in' } } });
		flow.answer(HANDOFF, failed(503, 'maintenance'), signedIn(sessionToken('user')));
		await flow.webSignIn.start();
		expect(flow.webSignIn.state).toEqual({ kind: 'signingIn' });
		expect(flow.steps).toHaveLength(1);
		await flow.steps[0]?.();
		expect(flow.webSignIn.state).toEqual({ kind: 'idle' });
		expect(flow.session.state?.user).toEqual(USER);
	});

	it('reads the return once, however often it’s asked', async () => {
		const flow = setup({ back: { outcome: { kind: 'signed-in' } } });
		flow.answer(HANDOFF, signedIn(sessionToken('user')));
		expect(flow.webSignIn.start()).toBe(flow.webSignIn.start());
		await flow.webSignIn.start();
		expect(flow.taken()).toBe(1);
		expect(flow.callsTo(HANDOFF)).toHaveLength(1);
	});

	it('keeps where the sign-in said to go on to', async () => {
		const flow = setup({
			back: { outcome: { kind: 'signed-in' }, room: 'ABCD', open: 'account' },
		});
		flow.answer(HANDOFF, signedIn(sessionToken('user')));
		void flow.webSignIn.start();
		expect(flow.webSignIn.destination).toEqual({ room: 'ABCD', open: 'account' });
	});

	it('keeps the account screen a page from no sign-in was opened with, and calls nothing', async () => {
		const flow = setup({ back: { open: 'account' } });
		await flow.webSignIn.start();
		expect(flow.webSignIn.destination).toEqual({ open: 'account' });
		expect(flow.states).toEqual([{ kind: 'idle' }]);
		expect(flow.calls).toEqual([]);
	});

	it('does nothing on a page that isn’t a sign-in’s return', async () => {
		const flow = setup();
		await flow.webSignIn.start();
		expect(flow.states).toEqual([{ kind: 'idle' }]);
		expect(flow.webSignIn.destination).toEqual({});
		expect(flow.calls).toEqual([]);
	});
});

describe('an account that hasn’t accepted the terms', () => {
	const back: LoginReturn = { outcome: { kind: 'consent-required' } };

	it('waits on "Before you play", sending nothing before the player chooses', async () => {
		const flow = setup({ back });
		await flow.webSignIn.start();
		expect(flow.webSignIn.state).toEqual({ kind: 'terms' });
		expect(flow.calls).toEqual([]);
	});

	it('is signed in once the player accepts, with this version’s terms, no token, where they play and the link’s source', async () => {
		const token = sessionToken('user');
		const flow = setup({ back });
		await flow.webSignIn.start();
		flow.answer(PENDING_ACCEPT, signedIn(token));
		await expect(flow.webSignIn.accept()).resolves.toEqual({ kind: 'in' });
		expect(flow.calls).toEqual([
			{
				path: PENDING_ACCEPT,
				body: { consent: CONSENT_VERSION, platform: 'android', from: 'bio' },
				session: undefined,
			},
		]);
		expect(flow.webSignIn.state).toEqual({ kind: 'idle' });
		expect(flow.kept()).toBe(token);
	});

	it('says the sign-in ran out when it did before the player accepted', async () => {
		const flow = setup({ back });
		await flow.webSignIn.start();
		flow.answer(PENDING_ACCEPT, failed(401, 'login_expired'));
		await expect(flow.webSignIn.accept()).resolves.toEqual({ kind: 'expired' });
		expect(flow.webSignIn.state).toEqual({ kind: 'failed', text: 'signIn.expired' });
		expect(flow.session.state).toBeNull();
	});

	it('stays on "Before you play" when accepting fails, for the player to press again', async () => {
		const flow = setup({ back });
		await flow.webSignIn.start();
		flow.answer(PENDING_ACCEPT, failed(409, 'consent_outdated'), 'offline');
		await expect(flow.webSignIn.accept()).resolves.toEqual({ kind: 'outdated' });
		await expect(flow.webSignIn.accept()).resolves.toEqual({
			kind: 'note',
			text: 'failure.offline',
			retry: true,
		});
		expect(flow.webSignIn.state).toEqual({ kind: 'terms' });
	});

	it('cancels on "Not now", leaving the player signed out with nothing said', async () => {
		const flow = setup({ back });
		await flow.webSignIn.start();
		flow.answer(PENDING_CANCEL, NO_CONTENT);
		flow.webSignIn.notNow();
		expect(flow.webSignIn.state).toEqual({ kind: 'idle' });
		expect(flow.calls).toEqual([{ path: PENDING_CANCEL, body: undefined, session: undefined }]);
		expect(flow.session.state).toBeNull();
		// Nothing is left to accept.
		await expect(flow.webSignIn.accept()).resolves.toEqual({ kind: 'expired' });
		expect(flow.callsTo(PENDING_ACCEPT)).toEqual([]);
	});

	it('leaves a guest who chose "Not now" as the guest, whatever the cancel answers', async () => {
		const guest = sessionToken('guest');
		const flow = setup({ saved: guest, back });
		await flow.webSignIn.start();
		flow.answer(PENDING_CANCEL, 'offline');
		flow.webSignIn.notNow();
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(flow.webSignIn.state).toEqual({ kind: 'idle' });
		expect(flow.kept()).toBe(guest);
		flow.webSignIn.notNow();
		expect(flow.callsTo(PENDING_CANCEL)).toHaveLength(1);
	});
});

describe('coming back from a sign-in that failed', () => {
	it('says nothing when the player said no at the provider', async () => {
		const flow = setup({ back: { outcome: { kind: 'failed', error: 'login_denied' } } });
		await flow.webSignIn.start();
		expect(flow.states).toEqual([{ kind: 'idle' }]);
		expect(flow.steps).toEqual([]);
		expect(flow.calls).toEqual([]);
	});

	it('says why for each code', async () => {
		const texts: Record<string, string> = {
			login_expired: 'signIn.expired',
			account_in_use: 'signIn.accountInUse',
			too_many_logins: 'failure.wait',
			bad_code: 'signIn.failed',
			missing_code: 'signIn.failed',
			bad_google_token: 'signIn.failed',
			discord_exchange_failed: 'signIn.failed',
			discord_rate_limited: 'signIn.rateLimited',
			discord_user_failed: 'signIn.failed',
			discord_not_configured: 'signIn.discordUnavailable',
			google_failed: 'signIn.failed',
			google_not_configured: 'signIn.googleUnavailable',
			session_revoked: 'signIn.signedOut',
			profile_failed: 'signIn.failed',
			internal: 'failure.unexpected',
			// A code this app doesn't know.
			something_new: 'failure.unexpected',
		};
		// Every code the server may come back with has its text here, but the one that needs none.
		expect(Object.keys(texts)).toEqual(
			expect.arrayContaining(LOGIN_ERROR_CODES.filter((code) => code !== 'login_denied')),
		);
		for (const [error, text] of Object.entries(texts)) {
			const flow = setup({ back: { outcome: { kind: 'failed', error } } });
			await flow.webSignIn.start();
			expect(flow.webSignIn.state, error).toEqual({ kind: 'failed', text });
			expect(flow.calls).toEqual([]);
		}
	});

	it('offers no "Try again": the sign-in left nothing to pick up', async () => {
		const flow = setup({ back: { outcome: { kind: 'failed', error: 'internal' } } });
		await flow.webSignIn.start();
		expect(flow.webSignIn.state).toEqual({ kind: 'failed', text: 'failure.unexpected' });
		await flow.webSignIn.pickUpAgain();
		expect(flow.calls).toEqual([]);
	});

	it('shows the maintenance screen for maintenance', async () => {
		const flow = setup({ back: { outcome: { kind: 'failed', error: 'maintenance' } } });
		await flow.webSignIn.start();
		expect(flow.steps).toHaveLength(1);
		expect(flow.webSignIn.state).toEqual({ kind: 'idle' });
		await flow.steps[0]?.();
		expect(flow.calls).toEqual([]);
	});
});

describe('a failure the screen that showed it is done with', () => {
	it('says nothing more once dismissed', async () => {
		const flow = setup({ back: { outcome: { kind: 'failed', error: 'account_in_use' } } });
		await flow.webSignIn.start();
		flow.webSignIn.dismiss();
		expect(flow.webSignIn.state).toEqual({ kind: 'idle' });
	});

	it('takes its "Try again" with it', async () => {
		const flow = setup({ back: { outcome: { kind: 'signed-in' } } });
		flow.answer(HANDOFF, 'offline', signedIn(sessionToken('user')));
		await flow.webSignIn.start();
		flow.webSignIn.dismiss();
		expect(flow.webSignIn.state).toEqual({ kind: 'idle' });
		await flow.webSignIn.pickUpAgain();
		expect(flow.callsTo(HANDOFF)).toHaveLength(1);
		expect(flow.session.state).toBeNull();
	});

	it('leaves anything but a failure as it is', async () => {
		const terms = setup({ back: { outcome: { kind: 'consent-required' } } });
		await terms.webSignIn.start();
		terms.webSignIn.dismiss();
		expect(terms.webSignIn.state).toEqual({ kind: 'terms' });

		const pickingUp = setup({ back: { outcome: { kind: 'signed-in' } } });
		pickingUp.answer(HANDOFF, signedIn(sessionToken('user')));
		const started = pickingUp.webSignIn.start();
		pickingUp.webSignIn.dismiss();
		expect(pickingUp.webSignIn.state).toEqual({ kind: 'signingIn' });
		await started;
		expect(pickingUp.session.state?.user).toEqual(USER);
	});
});
