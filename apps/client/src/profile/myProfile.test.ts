import { createApiClient, createSession, type Fetch, type SessionStore } from '@partydita/core';
import { CONSENT_VERSION, MY_PROFILE_ERROR_CODES, type MyProfile } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { loadMyProfile } from './myProfile';

const PROFILE: MyProfile = {
	user: {
		id: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
		name: 'Luna',
		kind: 'user',
		avatar: null,
		character: null,
		level: 4,
	},
	level: { xp: 150, level: 4, into: 15, needed: 75 },
	founder: false,
	foundersOpen: true,
	played: 12,
	won: 3,
	favorite: 'quiz',
	games: [{ game: 'quiz', played: 7, won: 2, best: 2710 }],
	achievements: [{ id: 'first_game', done: true, progress: 1, goal: 1 }],
	recent: [{ game: 'quiz', endedAt: 1_789_000_000_000, place: 1, won: true, players: 4 }],
	playedWith: [{ id: 'p-sol', name: 'Sol', avatar: null, games: 5 }],
};

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const TOKEN = `${base64url('{"alg":"HS256"}')}.${base64url(
	JSON.stringify({
		aud: 'session',
		sub: PROFILE.user.id,
		name: PROFILE.user.name,
		kind: PROFILE.user.kind,
		consent: CONSENT_VERSION,
		exp: 1_784_000_000,
	}),
)}.c2ln`;

interface Answer {
	readonly status: number;
	readonly body?: unknown;
}

const failed = (status: number, error: string): Answer => ({ status, body: { error } });

/**
 * A signed-in session, kept on a device, whose server answers every call with `answer`: none when
 * it can't be reached. It records each call's method, path and session.
 */
function setup(answer: Answer | undefined) {
	const calls: {
		readonly method: string;
		readonly path: string;
		readonly session: string | undefined;
	}[] = [];
	const fetch: Fetch = async (path, request) => {
		calls.push({
			method: request.method,
			path,
			session: request.headers.Authorization?.replace(/^Bearer /, ''),
		});
		if (answer === undefined) throw new TypeError('Failed to fetch');
		const { status, body } = answer;
		return { status, text: async () => (body === undefined ? '' : JSON.stringify(body)) };
	};
	let kept: string | undefined = TOKEN;
	const device: SessionStore = {
		savedSession: () => kept,
		saveSession: (next) => {
			kept = next;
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

describe('loadMyProfile', () => {
	it('asks for the player’s own profile with their session, and says what the server answers', async () => {
		const { session, calls } = setup({ status: 200, body: PROFILE });
		await expect(loadMyProfile(session)).resolves.toEqual({ kind: 'loaded', profile: PROFILE });
		expect(calls).toEqual([{ method: 'GET', path: '/api/profile', session: TOKEN }]);
	});

	it('forgets the session, and says so, when the account no longer exists', async () => {
		expect(MY_PROFILE_ERROR_CODES).toEqual(['session_revoked']);
		const { session, kept } = setup(failed(401, 'session_revoked'));
		await expect(loadMyProfile(session)).resolves.toEqual({ kind: 'signedOut' });
		expect(session.state).toBeNull();
		expect(kept()).toBeUndefined();
	});

	it('shows any other failure as every call does, and keeps the session', async () => {
		const shown: [Answer | undefined, object][] = [
			[failed(503, 'maintenance'), { kind: 'maintenance' }],
			[failed(429, 'too_many_requests'), { kind: 'note', text: 'failure.wait', retry: false }],
			[failed(500, 'internal'), { kind: 'note', text: 'failure.unexpected', retry: true }],
			[failed(400, 'some_new_code'), { kind: 'note', text: 'failure.unexpected', retry: true }],
			[
				{ status: 200, body: { ...PROFILE, level: { level: 4 } } },
				{ kind: 'note', text: 'failure.unexpected', retry: true },
			],
			[undefined, { kind: 'note', text: 'failure.offline', retry: true }],
		];
		for (const [answer, failure] of shown) {
			const { session, kept } = setup(answer);
			await expect(loadMyProfile(session)).resolves.toEqual(failure);
			expect(kept()).toBe(TOKEN);
		}
	});
});
