import { createApiClient, createSession, type Fetch } from '@partydita/core';
import {
	CONSENT_VERSION,
	type AccountKind,
	type LinkedAccount,
	type Me,
	type WebSignInProvider,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { accountsOffer, guestSignIns, LINK_START, SIGN_IN_START } from './linkedAccounts';
import { createWebSignIn } from './webSignIn';

const ID = '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11';

function me(kind: AccountKind, accounts: LinkedAccount[]): Me {
	return {
		user: { id: ID, name: 'Luna', kind, avatar: null, character: null, level: 2 },
		avatar: { choice: 'initial', photos: [] },
		accounts,
	};
}

const DISCORD: LinkedAccount = { provider: 'discord' };
const GOOGLE: LinkedAccount = { provider: 'google' };
const STEAM: LinkedAccount = { provider: 'steam' };

describe('guestSignIns', () => {
	it('offers each web provider where the page can leave for it, and none elsewhere', () => {
		expect(guestSignIns(true)).toEqual(['discord', 'google']);
		expect(guestSignIns(false)).toEqual([]);
	});
});

describe('accountsOffer', () => {
	it('offers a guest a sign-in with each web provider, and nothing where the page can’t leave', () => {
		expect(accountsOffer(me('guest', []), true)).toEqual({
			kind: 'guest',
			signIn: ['discord', 'google'],
		});
		expect(accountsOffer(me('guest', []), false)).toEqual({ kind: 'guest', signIn: [] });
	});

	it('lists an account’s linked ones in the server’s order, and links the web providers it lacks', () => {
		expect(accountsOffer(me('user', [DISCORD]), true)).toEqual({
			kind: 'account',
			linked: [{ provider: 'discord', unlink: false }],
			link: ['google'],
		});
		expect(accountsOffer(me('user', [STEAM]), true)).toEqual({
			kind: 'account',
			linked: [{ provider: 'steam', unlink: false }],
			link: ['discord', 'google'],
		});
		expect(accountsOffer(me('user', [DISCORD, GOOGLE]), true)).toMatchObject({ link: [] });
	});

	it('offers to unlink an account only while another stays, so never the last one', () => {
		const unlinkable = (accounts: LinkedAccount[]) => {
			const offer = accountsOffer(me('user', accounts), true);
			return offer.kind === 'account' ? offer.linked.map((row) => row.unlink) : [];
		};
		expect(unlinkable([DISCORD])).toEqual([false]);
		expect(unlinkable([GOOGLE])).toEqual([false]);
		expect(unlinkable([DISCORD, GOOGLE])).toEqual([true, true]);
		expect(unlinkable([DISCORD, STEAM, GOOGLE])).toEqual([true, true, true]);
		// One account listed twice is still the last one.
		expect(unlinkable([GOOGLE, GOOGLE])).toEqual([false]);
	});

	it('only lists the linked accounts where the page can’t leave, as in the Activity', () => {
		expect(accountsOffer(me('user', [DISCORD, GOOGLE]), false)).toEqual({
			kind: 'account',
			linked: [
				{ provider: 'discord', unlink: false },
				{ provider: 'google', unlink: false },
			],
			link: [],
		});
	});
});

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** A session token of a `kind` of account, carrying the consent. */
function sessionToken(kind: AccountKind): string {
	const claims = {
		aud: 'session',
		sub: ID,
		name: 'Luna',
		kind,
		consent: CONSENT_VERSION,
		exp: 1_784_000_000,
	};
	return `${base64url('{"alg":"HS256"}')}.${base64url(JSON.stringify(claims))}.c2ln`;
}

/**
 * Starts the web sign-in with `provider` as the screen does, for a player whose session is of
 * `kind`, and says what was sent and where the page went.
 */
async function startFromScreen(kind: AccountKind, provider: WebSignInProvider) {
	const token = sessionToken(kind);
	const calls: { path: string; body: unknown; session: string | undefined }[] = [];
	const fetch: Fetch = async (path, request) => {
		calls.push({
			path,
			body: request.body === undefined ? undefined : JSON.parse(request.body),
			session: request.headers.Authorization?.replace(/^Bearer /, ''),
		});
		return { status: 200, text: async () => JSON.stringify({ url: 'https://provider.test/auth' }) };
	};
	const session = createSession({
		api: createApiClient(fetch),
		identity: {
			available: true,
			savedSession: () => token,
			saveSession: () => true,
			forgetSession: () => {},
		},
	});
	const sentTo: string[] = [];
	const webSignIn = createWebSignIn({
		session,
		redirect: { go: (url) => void sentTo.push(url), takeReturn: () => undefined },
		arrival: { platform: 'web' },
		onMaintenance: () => {},
	});
	const offer = accountsOffer(me(kind, kind === 'guest' ? [] : [DISCORD]), true);
	const start = offer.kind === 'guest' ? SIGN_IN_START : LINK_START;
	const departure = await webSignIn.signInWith(provider, start);
	return { departure, calls, sentTo, token };
}

describe('starting a sign-in from the account screen', () => {
	it('links a provider to the signed-in account, and comes back to the screen', async () => {
		const { departure, calls, sentTo, token } = await startFromScreen('user', 'google');
		expect(departure).toEqual({ kind: 'leaving' });
		expect(calls).toEqual([
			{ path: '/api/auth/google/start', body: { intent: 'link', open: 'account' }, session: token },
		]);
		expect(sentTo).toEqual(['https://provider.test/auth']);
	});

	it('signs a guest in with their session, which keeps everything, and comes back to the screen', async () => {
		const { calls, token } = await startFromScreen('guest', 'discord');
		expect(calls).toEqual([
			{ path: '/api/auth/discord/start', body: { open: 'account' }, session: token },
		]);
	});
});
