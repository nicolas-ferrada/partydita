import { createApiClient, createSession, type Fetch, type SessionStore } from '@partydita/core';
import {
	CONSENT_VERSION,
	LOGOUT_EVERYWHERE_ERROR_CODES,
	ME_ERROR_CODES,
	OBS_KEY_ERROR_CODES,
	PROFILE_ERROR_CODES,
	UNLINK_ERROR_CODES,
	type Me,
	type PublicUser,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { eraseAccount, loadMe, logOutAll, newObsLink, saveProfile, unlink } from './account';

const USER: PublicUser = {
	id: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
	name: 'Luna',
	kind: 'user',
	avatar: null,
	character: null,
	level: 4,
};

const ME: Me = {
	user: USER,
	avatar: { choice: 'photo:discord', photos: [{ provider: 'discord', key: 'u:discord1' }] },
	accounts: [{ provider: 'discord' }, { provider: 'google' }],
};

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

let issued = 0;

/** A new session token for `user`, unlike any other, carrying the consent. */
function sessionToken(user: PublicUser = USER): string {
	issued += 1;
	const claims = {
		aud: 'session',
		sub: user.id,
		name: user.name,
		kind: user.kind,
		consent: CONSENT_VERSION,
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
 * A signed-in session, kept on a device, whose server answers every call with `answer`: none when
 * it can't be reached. It records each call's method, path, body and session.
 */
function setup(answer: Answer | undefined) {
	const calls: {
		readonly method: string;
		readonly path: string;
		readonly body: unknown;
		readonly session: string | undefined;
	}[] = [];
	const fetch: Fetch = async (path, request) => {
		calls.push({
			method: request.method,
			path,
			body: request.body === undefined ? undefined : JSON.parse(request.body),
			session: request.headers.Authorization?.replace(/^Bearer /, ''),
		});
		if (answer === undefined) throw new TypeError('Failed to fetch');
		const { status, body } = answer;
		return { status, text: async () => (body === undefined ? '' : JSON.stringify(body)) };
	};
	const token = sessionToken();
	let kept: string | undefined = token;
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
	return { session, calls, token, kept: () => kept };
}

/** Every failure any call can meet, and what it shows. */
const COMMON: [Answer | undefined, object][] = [
	[failed(503, 'maintenance'), { kind: 'maintenance' }],
	[failed(429, 'too_many_requests'), { kind: 'note', text: 'failure.wait', retry: false }],
	[failed(500, 'internal'), { kind: 'note', text: 'failure.unexpected', retry: true }],
	[failed(400, 'some_new_code'), { kind: 'note', text: 'failure.unexpected', retry: true }],
	[
		{ status: 200, body: { nothing: 'useful' } },
		{ kind: 'note', text: 'failure.unexpected', retry: true },
	],
	[undefined, { kind: 'note', text: 'failure.offline', retry: true }],
];

describe('loadMe', () => {
	it('asks who the player is with their session, and says what the server answers', async () => {
		const { session, calls, token } = setup({ status: 200, body: ME });
		await expect(loadMe(session)).resolves.toEqual({ kind: 'loaded', me: ME });
		expect(calls).toEqual([{ method: 'GET', path: '/api/me', body: undefined, session: token }]);
	});

	it('forgets the session, and says so, when the account no longer exists', async () => {
		expect(ME_ERROR_CODES).toEqual(['session_revoked']);
		const { session, kept } = setup(failed(401, 'session_revoked'));
		await expect(loadMe(session)).resolves.toEqual({ kind: 'signedOut' });
		expect(session.state).toBeNull();
		expect(kept()).toBeUndefined();
	});

	it('shows any other failure as every call does, and keeps the session', async () => {
		for (const [answer, shown] of COMMON) {
			const { session, token, kept } = setup(answer);
			await expect(loadMe(session)).resolves.toEqual(shown);
			expect(kept()).toBe(token);
		}
	});
});

describe('saveProfile', () => {
	it('sends the change and keeps the new session the server answers', async () => {
		const renamed = { ...USER, name: 'Sol', avatar: 'p:bee' };
		const next = sessionToken(renamed);
		const { session, calls, token, kept } = setup({
			status: 200,
			body: { session: next, user: renamed },
		});
		await expect(saveProfile(session, { nickname: 'Sol', avatar: 'bee' })).resolves.toEqual({
			kind: 'saved',
			user: renamed,
		});
		expect(calls).toEqual([
			{
				method: 'POST',
				path: '/api/account/profile',
				body: { nickname: 'Sol', avatar: 'bee' },
				session: token,
			},
		]);
		expect(kept()).toBe(next);
		expect(session.state?.user).toEqual(renamed);
	});

	it('sends the default avatar as null', async () => {
		const { session, calls } = setup({
			status: 200,
			body: { session: sessionToken(), user: USER },
		});
		await saveProfile(session, { avatar: null });
		expect(calls[0]?.body).toEqual({ avatar: null });
	});

	it('has a text for each of its refusals, or forgets the session', async () => {
		const shown: Record<string, object> = {};
		for (const code of PROFILE_ERROR_CODES) {
			const { session } = setup(failed(code === 'too_many_changes' ? 429 : 400, code));
			shown[code] = await saveProfile(session, { nickname: 'Sol' });
		}
		expect(shown).toEqual({
			bad_nickname: { kind: 'refused', text: 'account.badNickname' },
			blocked_word: { kind: 'refused', text: 'account.blockedWord' },
			bad_avatar: { kind: 'refused', text: 'account.badAvatar' },
			bad_character: { kind: 'refused', text: 'account.badCharacter' },
			// Never sent by the app, which always sends a change: its mistake if it does.
			nothing_to_change: { kind: 'note', text: 'failure.unexpected', retry: true },
			session_revoked: { kind: 'signedOut' },
			too_many_changes: { kind: 'note', text: 'failure.wait', retry: false },
		});
	});

	it('forgets the session when the account no longer exists, and keeps it on a refusal', async () => {
		const revoked = setup(failed(401, 'session_revoked'));
		await saveProfile(revoked.session, { avatar: 'bee' });
		expect(revoked.kept()).toBeUndefined();
		const refused = setup(failed(400, 'blocked_word'));
		await saveProfile(refused.session, { nickname: 'Sol' });
		expect(refused.kept()).toBe(refused.token);
	});

	it('shows any other failure as every call does', async () => {
		for (const [answer, shown] of COMMON) {
			const { session } = setup(answer);
			await expect(saveProfile(session, { avatar: 'initial' })).resolves.toEqual(shown);
		}
	});
});

describe('unlink', () => {
	it('sends the provider and keeps the new session the server answers', async () => {
		const next = sessionToken();
		const { session, calls, token, kept } = setup({
			status: 200,
			body: { session: next, user: USER },
		});
		await expect(unlink(session, 'google')).resolves.toEqual({ kind: 'unlinked' });
		expect(calls).toEqual([
			{ method: 'POST', path: '/api/account/unlink', body: { provider: 'google' }, session: token },
		]);
		expect(kept()).toBe(next);
	});

	it('has a text for each of its refusals, or forgets the session', async () => {
		const STATUS: Record<string, number> = {
			bad_provider: 400,
			session_revoked: 401,
			not_linked: 404,
			last_account: 409,
			too_many_changes: 429,
		};
		const shown: Record<string, object> = {};
		for (const code of UNLINK_ERROR_CODES) {
			const { session } = setup(failed(STATUS[code] ?? 400, code));
			shown[code] = await unlink(session, 'discord');
		}
		expect(shown).toEqual({
			// Never sent by the app, which sends a provider it listed: its mistake if it does.
			bad_provider: { kind: 'note', text: 'failure.unexpected', retry: true },
			session_revoked: { kind: 'signedOut' },
			not_linked: { kind: 'refused', text: 'account.notLinked' },
			last_account: { kind: 'refused', text: 'account.lastAccount' },
			too_many_changes: { kind: 'note', text: 'failure.wait', retry: false },
		});
	});

	it('shows any other failure as every call does', async () => {
		for (const [answer, shown] of COMMON) {
			const { session } = setup(answer);
			await expect(unlink(session, 'google')).resolves.toEqual(shown);
		}
	});
});

describe.each([
	['logOutAll', logOutAll, '/api/account/logout-all'],
	['eraseAccount', eraseAccount, '/api/account/delete'],
] as const)('%s', (_, end, path) => {
	it('sends the call with the session, then forgets the session on this device', async () => {
		const { session, calls, token, kept } = setup({ status: 204 });
		await expect(end(session)).resolves.toEqual({ kind: 'ended' });
		expect(calls).toEqual([{ method: 'POST', path, body: undefined, session: token }]);
		expect(session.state).toBeNull();
		expect(kept()).toBeUndefined();
	});

	it('drops a renewal of the session still on its way', async () => {
		let renewed: (answer: Answer) => void = () => {};
		const fetch: Fetch = async (sent) => {
			const { status, body }: Answer =
				sent === '/api/auth/refresh'
					? await new Promise<Answer>((resolve) => (renewed = resolve))
					: { status: 204 };
			return { status, text: async () => (body === undefined ? '' : JSON.stringify(body)) };
		};
		let kept: string | undefined = sessionToken();
		const session = createSession({
			api: createApiClient(fetch),
			identity: {
				available: true,
				savedSession: () => kept,
				saveSession: (next) => {
					kept = next;
					return true;
				},
				forgetSession: () => {
					kept = undefined;
				},
			},
		});
		const renewal = session.renew();
		await expect(end(session)).resolves.toEqual({ kind: 'ended' });
		renewed({ status: 200, body: { session: sessionToken(), user: USER } });
		await expect(renewal).resolves.toBe(false);
		expect(session.state).toBeNull();
		expect(kept).toBeUndefined();
	});

	it('says the screen closes when the account no longer exists, as the session forgets it', async () => {
		const { session, kept } = setup(failed(401, 'session_revoked'));
		await expect(end(session)).resolves.toEqual({ kind: 'signedOut' });
		expect(session.state).toBeNull();
		expect(kept()).toBeUndefined();
	});

	it('waits a moment after too many changes, and keeps the session', async () => {
		expect(LOGOUT_EVERYWHERE_ERROR_CODES).toEqual(['too_many_changes']);
		const { session, token, kept } = setup(failed(429, 'too_many_changes'));
		await expect(end(session)).resolves.toEqual({
			kind: 'note',
			text: 'failure.wait',
			retry: false,
		});
		expect(kept()).toBe(token);
	});

	it('shows any other failure as every call does, and keeps the session', async () => {
		// Their success has no body to check, so none of them answers off the API's shape.
		for (const [answer, shown] of COMMON.filter(([answer]) => answer?.status !== 200)) {
			const { session, token, kept } = setup(answer);
			await expect(end(session)).resolves.toEqual(shown);
			expect(kept()).toBe(token);
			expect(session.state).not.toBeNull();
		}
	});
});

describe('newObsLink', () => {
	const LINK = { key: 'obs-link-test-key', connected: true };

	it('asks for a new key with the session, and says it was made, keeping nothing of it', async () => {
		const { session, calls, token, kept } = setup({ status: 200, body: LINK });
		const made = await newObsLink(session);
		expect(made).toEqual({ kind: 'made' });
		expect(JSON.stringify(made)).not.toContain(LINK.key);
		expect(calls).toEqual([
			{ method: 'POST', path: '/api/obs/link', body: { reset: true }, session: token },
		]);
		expect(kept()).toBe(token);
	});

	it.each([
		[404, 'no_profile'],
		[401, 'session_revoked'],
	])(
		'says the screen closes when the account no longer exists (%i %s), forgetting the session',
		async (status, code) => {
			const { session, kept } = setup(failed(status, code));
			await expect(newObsLink(session)).resolves.toEqual({ kind: 'signedOut' });
			expect(session.state).toBeNull();
			expect(kept()).toBeUndefined();
		},
	);

	it('waits a moment after too many new links, and keeps the session', async () => {
		expect(OBS_KEY_ERROR_CODES).toEqual(['no_profile', 'too_many_changes']);
		const { session, token, kept } = setup(failed(429, 'too_many_changes'));
		await expect(newObsLink(session)).resolves.toEqual({
			kind: 'note',
			text: 'failure.wait',
			retry: false,
		});
		expect(kept()).toBe(token);
	});

	it('shows any other failure as every call does, and keeps the session', async () => {
		for (const [answer, shown] of COMMON) {
			const { session, token, kept } = setup(answer);
			await expect(newObsLink(session)).resolves.toEqual(shown);
			expect(kept()).toBe(token);
			expect(session.state).not.toBeNull();
		}
	});
});
