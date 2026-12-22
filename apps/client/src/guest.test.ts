import {
	createApiClient,
	createSession,
	type Fetch,
	type HttpRequest,
	type SessionStore,
} from '@partydita/core';
import {
	characterKey,
	CONSENT_VERSION,
	readCharacterKey,
	type Arrival,
	type PublicUser,
} from '@partydita/protocol';
import { readable } from 'svelte/store';
import { describe, expect, it } from 'vitest';
import { pickLook } from './entryLook';
import { enterAsGuest } from './guest';
import { dressPlayer } from './playerLook';

/** A player in a browser, whom no link said where they came from. */
const WEB: Arrival = { platform: 'web' };

const USER: PublicUser = {
	id: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
	name: 'Dancing Taco',
	kind: 'guest',
	avatar: null,
	character: null,
	level: 1,
};

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** A guest's session token, which carries the consent as the server's does, and `claims` besides. */
const tokenOf = (claims: object = {}): string =>
	`${base64url('{"alg":"HS256"}')}.${base64url(
		JSON.stringify({
			aud: 'session',
			sub: USER.id,
			name: USER.name,
			kind: 'guest',
			consent: CONSENT_VERSION,
			exp: 1_784_000_000,
			...claims,
		}),
	)}.c2ln`;

const TOKEN = tokenOf();

/**
 * A session with no player yet, on a device that keeps what it's given, whose server answers every
 * call with `status` and `body`, or can't be reached when `status` is undefined.
 */
function setup(status: number | undefined, body?: unknown) {
	const calls: { readonly path: string; readonly request: HttpRequest }[] = [];
	const fetch: Fetch = async (path, request) => {
		calls.push({ path, request });
		if (status === undefined) throw new TypeError('Failed to fetch');
		return { status, text: async () => (body === undefined ? '' : JSON.stringify(body)) };
	};
	let kept: string | undefined;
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
	return { session, calls, kept: () => kept };
}

describe('enterAsGuest', () => {
	it('creates a guest with the nickname and this version’s consent, and keeps the session', async () => {
		const { session, calls, kept } = setup(200, { session: TOKEN, user: USER });
		expect(calls).toEqual([]);
		await expect(enterAsGuest(session, 'Dancing Taco', WEB)).resolves.toEqual({ kind: 'in' });
		expect(calls).toHaveLength(1);
		const [call] = calls;
		expect(call?.path).toBe('/api/auth/guest');
		expect(call?.request.method).toBe('POST');
		expect(call?.request.headers.Authorization).toBeUndefined();
		expect(JSON.parse(call?.request.body ?? '')).toStrictEqual({
			nickname: 'Dancing Taco',
			consent: CONSENT_VERSION,
			platform: 'web',
		});
		expect(session.state).toMatchObject({ user: USER, consent: true });
		expect(kept()).toBe(TOKEN);
	});

	it('saves the character the entry showed on the new guest, who then wears it in the plaza', async () => {
		const look = pickLook(() => 0.42);
		const key = characterKey(look.character);
		const wearing: PublicUser = { ...USER, character: key };
		const dressed = tokenOf({ ch: key });
		const calls: { readonly path: string; readonly request: HttpRequest }[] = [];
		const fetch: Fetch = async (path, request) => {
			calls.push({ path, request });
			const body =
				path === '/api/auth/guest'
					? { session: TOKEN, user: USER }
					: { session: dressed, user: wearing };
			return { status: 200, text: async () => JSON.stringify(body) };
		};
		const session = createSession({
			api: createApiClient(fetch),
			identity: { available: false },
		});
		const drawn: unknown[] = [];
		dressPlayer(session, readable(null), { setPlayer: (player) => drawn.push(player) });

		await expect(enterAsGuest(session, 'Dancing Taco', WEB, look.save)).resolves.toEqual({
			kind: 'in',
		});
		expect(calls.map(({ path }) => path)).toEqual(['/api/auth/guest', '/api/account/profile']);
		expect(calls[1]?.request.headers.Authorization).toBe(`Bearer ${TOKEN}`);
		expect(JSON.parse(calls[1]?.request.body ?? '')).toStrictEqual({ character: key });
		// The plaza never drew the guest in anything but the look the entry showed.
		expect(drawn).toEqual([null, { id: USER.id, character: look.character }]);
		expect(readCharacterKey(session.state?.user.character ?? null)).toEqual(look.character);
	});

	it('lets the guest in as their id dresses them where saving the character fails', async () => {
		const look = pickLook(() => 0.42);
		const fetch: Fetch = async (path) =>
			path === '/api/auth/guest'
				? { status: 200, text: async () => JSON.stringify({ session: TOKEN, user: USER }) }
				: { status: 503, text: async () => JSON.stringify({ error: 'maintenance' }) };
		const session = createSession({
			api: createApiClient(fetch),
			identity: { available: false },
		});
		await expect(enterAsGuest(session, 'Dancing Taco', WEB, look.save)).resolves.toEqual({
			kind: 'in',
		});
		expect(session.state?.user).toEqual(USER);
	});

	it('says where the guest plays and the source of the link that brought them, as it accepts', async () => {
		const { session, calls } = setup(200, { session: TOKEN, user: USER });
		const arrival: Arrival = { platform: 'android', from: 'ad-tiktok' };
		await expect(enterAsGuest(session, 'Luna', arrival)).resolves.toEqual({ kind: 'in' });
		expect(JSON.parse(calls[0]?.request.body ?? '')).toStrictEqual({
			nickname: 'Luna',
			consent: CONSENT_VERSION,
			platform: 'android',
			from: 'ad-tiktok',
		});
	});

	it('says why the server refused the nickname, and keeps nothing', async () => {
		for (const [code, text] of [
			['bad_nickname', 'entry.badNickname'],
			['blocked_word', 'entry.blockedWord'],
		]) {
			const { session, kept } = setup(400, { error: code });
			await expect(enterAsGuest(session, ' ', WEB)).resolves.toEqual({ kind: 'refused', text });
			expect(session.state).toBeNull();
			expect(kept()).toBeUndefined();
		}
	});

	it('says this version is out of date when the server asks for the consent it sent', async () => {
		const { session } = setup(409, { error: 'consent_required' });
		await expect(enterAsGuest(session, 'Luna', WEB)).resolves.toEqual({ kind: 'outdated' });
	});

	it('asks to wait a moment after too many new guests, with no "Try again"', async () => {
		const { session } = setup(429, { error: 'too_many_logins' });
		await expect(enterAsGuest(session, 'Luna', WEB)).resolves.toEqual({
			kind: 'note',
			text: 'failure.wait',
			retry: false,
		});
	});

	it('shows the maintenance screen while the server is in maintenance', async () => {
		const { session } = setup(503, { error: 'maintenance' });
		await expect(enterAsGuest(session, 'Luna', WEB)).resolves.toEqual({ kind: 'maintenance' });
	});

	it('offers "Try again" with no connection and after an unexpected failure', async () => {
		const offline = setup(undefined);
		await expect(enterAsGuest(offline.session, 'Luna', WEB)).resolves.toEqual({
			kind: 'note',
			text: 'failure.offline',
			retry: true,
		});
		for (const [status, body] of [
			[500, { error: 'internal' }],
			[400, { error: 'something_new' }],
			[200, { session: 'not a session', user: USER }],
		] as const) {
			const { session, kept } = setup(status, body);
			await expect(enterAsGuest(session, 'Luna', WEB)).resolves.toEqual({
				kind: 'note',
				text: 'failure.unexpected',
				retry: true,
			});
			expect(kept()).toBeUndefined();
		}
	});
});
