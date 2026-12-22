import {
	changeProfile,
	CONSENT_VERSION,
	getMe,
	ProtocolError,
	REFRESH_ERROR_CODES,
	signInAsGuest,
	signInWithDiscordActivity,
	startWebSignIn,
	type PublicUser,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createApiClient, type Fetch } from '../api/client';
import { ApiError, NetworkError } from '../api/errors';
import { createSession, type SessionOptions, type SessionState } from './session';

const NOW = Date.UTC(2026, 10, 7, 12);
const HOUR = 60 * 60;
const ID = '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11';
const USER: PublicUser = {
	id: ID,
	name: 'Luna',
	kind: 'guest',
	avatar: null,
	character: null,
	level: 1,
};

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

let issued = 0;

/** A new session token, unlike any other, whose `exp` is `hoursLeft` from NOW. */
function sessionToken(hoursLeft = 24, claims: object = {}): string {
	issued += 1;
	const payload = {
		aud: 'session',
		sub: ID,
		name: USER.name,
		kind: USER.kind,
		consent: CONSENT_VERSION,
		exp: NOW / 1000 + hoursLeft * HOUR,
		...claims,
	};
	return `${base64url('{"alg":"HS256"}')}.${base64url(JSON.stringify(payload))}.c2ln${issued}`;
}

interface Answer {
	readonly status: number;
	readonly body?: unknown;
}

function deferred<T>() {
	let resolve: (value: T) => void = () => {};
	const promise = new Promise<T>((settle) => {
		resolve = settle;
	});
	return { promise, resolve };
}

/**
 * A server that answers each path's calls with the answers queued for it, in order, recording
 * each call's path and session. An answer that throws stands for a network failure.
 */
function fakeServer() {
	const calls: { readonly path: string; readonly session: string | undefined }[] = [];
	const queues = new Map<string, (() => Answer | Promise<Answer>)[]>();
	const fetch: Fetch = async (path, request) => {
		calls.push({ path, session: request.headers.Authorization?.replace(/^Bearer /, '') });
		const next = queues.get(path)?.shift();
		const { status, body } = next ? await next() : { status: 599, body: { error: 'unscripted' } };
		return { status, text: async () => (body === undefined ? '' : JSON.stringify(body)) };
	};
	return {
		calls,
		fetch,
		/** Queues answers for `path`'s next calls. */
		answer(path: string, ...answers: (Answer | (() => Answer | Promise<Answer>))[]) {
			const queue = queues.get(path) ?? [];
			for (const answer of answers)
				queue.push(typeof answer === 'function' ? answer : () => answer);
			queues.set(path, queue);
		},
		/** The calls to `path`. */
		callsTo(path: string) {
			return calls.filter((call) => call.path === path);
		},
	};
}

const REFRESH = '/api/auth/refresh';
const ME = '/api/me';
const ME_BODY = { user: USER, avatar: { choice: 'initial', photos: [] }, accounts: [] };

/** A session on a device that keeps `saved`, with a fake server and every state it tells. */
function setup(saved?: string) {
	const server = fakeServer();
	let kept = saved;
	const identity: SessionOptions['identity'] = {
		available: true,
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
		api: createApiClient(server.fetch),
		identity,
		now: () => NOW,
	});
	const states: SessionState[] = [];
	session.subscribe((state) => states.push(state));
	return { server, session, states, kept: () => kept };
}

const renewed = (session: string, user: PublicUser = USER): Answer => ({
	status: 200,
	body: { session, user },
});
const failed = (status: number, error: string): Answer => ({ status, body: { error } });

describe('createSession', () => {
	it('starts with the player the device’s session names, and sends nothing until asked', () => {
		const { session, server } = setup(sessionToken());
		expect(session.state).toMatchObject({ user: USER, consent: true, claims: { sub: ID } });
		expect(server.calls).toEqual([]);
	});

	it('starts with no session where the device keeps none or one that isn’t a session', async () => {
		for (const saved of [undefined, 'a.b.c']) {
			const { session, server, kept } = setup(saved);
			expect(session.state).toBeNull();
			expect(kept()).toBeUndefined();
			await expect(session.start()).resolves.toBe(false);
			expect(server.calls).toEqual([]);
		}
	});

	it('tells whether the session carries the current terms’ acceptance', () => {
		expect(setup(sessionToken(24, { consent: undefined })).session.state?.consent).toBe(false);
		expect(setup(sessionToken(24, { consent: '2020-01-01' })).session.state?.consent).toBe(false);
	});

	it('works without the device keeping it, for as long as the page lives', async () => {
		const server = fakeServer();
		const next = sessionToken();
		server.answer('/api/auth/guest', renewed(next));
		const session = createSession({
			api: createApiClient(server.fetch),
			identity: { available: false },
			now: () => NOW,
		});
		await session.replaceWith(signInAsGuest('Luna'));
		expect(session.state?.user).toEqual(USER);
	});
});

describe('the session at start', () => {
	it('renews the device’s session, once however often it’s asked, and keeps the new one', async () => {
		const old = sessionToken(1);
		const next = sessionToken();
		const leveled = { ...USER, level: 2 };
		const { session, server, states, kept } = setup(old);
		server.answer(REFRESH, renewed(next, leveled));
		const started = session.start();
		expect(session.start()).toBe(started);
		await expect(started).resolves.toBe(true);
		expect(server.calls).toEqual([{ path: REFRESH, session: old }]);
		expect(kept()).toBe(next);
		expect(session.state?.user).toEqual(leveled);
		expect(states.map((state) => state?.user.level)).toEqual([1, 2]);
	});

	it('forgets the session on each code that says it’s dead', async () => {
		for (const code of REFRESH_ERROR_CODES) {
			const { session, server, states, kept } = setup(sessionToken());
			server.answer(REFRESH, failed(401, code));
			await expect(session.start()).resolves.toBe(false);
			expect(session.state).toBeNull();
			expect(kept()).toBeUndefined();
			expect(states.at(-1)).toBeNull();
		}
	});

	it('keeps the session when the renewal can’t tell, and says why', async () => {
		const answers: [Answer | (() => never), new (...args: never[]) => Error][] = [
			[failed(503, 'maintenance'), ApiError],
			[failed(500, 'internal'), ApiError],
			[{ status: 200, body: { session: 'not a session', user: USER } }, ProtocolError],
			[{ status: 200, body: { session: sessionToken() } }, ProtocolError],
			[
				() => {
					throw new TypeError('Failed to fetch');
				},
				NetworkError,
			],
		];
		for (const [answer, kind] of answers) {
			const old = sessionToken();
			const { session, server, states, kept } = setup(old);
			server.answer(REFRESH, answer);
			const error = await session.start().catch((caught: unknown) => caught);
			expect(error).toBeInstanceOf(kind);
			expect(String(error)).not.toContain(old);
			expect(kept()).toBe(old);
			expect(states).toHaveLength(1);
		}
	});

	it('is renewed again on asking once the start’s renewal couldn’t tell', async () => {
		const old = sessionToken();
		const next = sessionToken();
		const { session, server, kept } = setup(old);
		server.answer(REFRESH, failed(500, 'internal'), renewed(next));
		await expect(session.start()).rejects.toBeInstanceOf(ApiError);
		await expect(session.renew()).resolves.toBe(true);
		expect(server.calls).toEqual([
			{ path: REFRESH, session: old },
			{ path: REFRESH, session: old },
		]);
		expect(kept()).toBe(next);
	});

	it('shares the start’s renewal when asked again while it’s on its way', async () => {
		const { session, server } = setup(sessionToken());
		const answer = deferred<Answer>();
		server.answer(REFRESH, () => answer.promise);
		const started = session.start();
		const again = session.renew();
		answer.resolve(renewed(sessionToken()));
		await expect(Promise.all([started, again])).resolves.toEqual([true, true]);
		expect(server.callsTo(REFRESH)).toHaveLength(1);
	});
});

describe('an authorized call answered 401 unauthorized', () => {
	it('renews the session once and retries the call once with the new one', async () => {
		const old = sessionToken();
		const next = sessionToken();
		const { session, server, kept } = setup(old);
		server.answer(ME, failed(401, 'unauthorized'), { status: 200, body: ME_BODY });
		server.answer(REFRESH, renewed(next));
		await expect(session.send(getMe())).resolves.toMatchObject({ user: USER });
		expect(server.calls).toEqual([
			{ path: ME, session: old },
			{ path: REFRESH, session: old },
			{ path: ME, session: next },
		]);
		expect(kept()).toBe(next);
	});

	it('fails when the retry is answered 401 too, without renewing again', async () => {
		const { session, server } = setup(sessionToken());
		server.answer(ME, failed(401, 'unauthorized'), failed(401, 'unauthorized'));
		server.answer(REFRESH, renewed(sessionToken()), renewed(sessionToken()));
		await expect(session.send(getMe())).rejects.toMatchObject({
			status: 401,
			code: 'unauthorized',
		});
		expect(server.callsTo(REFRESH)).toHaveLength(1);
		expect(server.callsTo(ME)).toHaveLength(2);
	});

	it('shares one renewal among the calls answered 401 together', async () => {
		const next = sessionToken();
		const { session, server } = setup(sessionToken());
		const refresh = deferred<Answer>();
		server.answer(ME, failed(401, 'unauthorized'), failed(401, 'unauthorized'));
		server.answer(ME, { status: 200, body: ME_BODY }, { status: 200, body: ME_BODY });
		server.answer(REFRESH, () => refresh.promise);
		const calls = Promise.all([session.send(getMe()), session.send(getMe())]);
		await new Promise((resolve) => setTimeout(resolve, 0));
		refresh.resolve(renewed(next));
		await calls;
		expect(server.callsTo(REFRESH)).toHaveLength(1);
		expect(server.callsTo(ME).slice(2)).toEqual([
			{ path: ME, session: next },
			{ path: ME, session: next },
		]);
	});

	it('is retried with a session renewed meanwhile, without renewing it again', async () => {
		const next = sessionToken();
		const { session, server } = setup(sessionToken());
		const late = deferred<Answer>();
		server.answer(ME, () => late.promise, { status: 200, body: ME_BODY });
		server.answer(REFRESH, renewed(next));
		const call = session.send(getMe());
		await session.start();
		late.resolve(failed(401, 'unauthorized'));
		await expect(call).resolves.toMatchObject({ user: USER });
		expect(server.callsTo(REFRESH)).toHaveLength(1);
		expect(server.calls.at(-1)).toEqual({ path: ME, session: next });
	});

	it('fails, and the session is forgotten, when the renewal finds it dead', async () => {
		const { session, server, kept } = setup(sessionToken());
		server.answer(ME, failed(401, 'unauthorized'));
		server.answer(REFRESH, failed(401, 'session_revoked'));
		await expect(session.send(getMe())).rejects.toMatchObject({ code: 'unauthorized' });
		expect(session.state).toBeNull();
		expect(kept()).toBeUndefined();
		expect(server.callsTo(ME)).toHaveLength(1);
	});

	it('fails with the renewal’s own failure when it can’t tell', async () => {
		const old = sessionToken();
		const { session, server, kept } = setup(old);
		server.answer(ME, failed(401, 'unauthorized'));
		server.answer(REFRESH, failed(503, 'maintenance'));
		await expect(session.send(getMe())).rejects.toMatchObject({ code: 'maintenance' });
		expect(kept()).toBe(old);
	});

	it('is left to its caller when the endpoint answers unauthorized with a meaning of its own', async () => {
		const { session, server } = setup(sessionToken());
		server.answer('/api/auth/google/start', failed(401, 'unauthorized'));
		await expect(session.send(startWebSignIn('google'))).rejects.toMatchObject({
			code: 'unauthorized',
		});
		expect(server.callsTo(REFRESH)).toEqual([]);
	});

	it('doesn’t renew after any other failure, nor without a session', async () => {
		const { session, server } = setup(sessionToken());
		server.answer(ME, failed(503, 'maintenance'), failed(401, 'session_revoked'));
		await expect(session.send(getMe())).rejects.toMatchObject({ code: 'maintenance' });
		await expect(session.send(getMe())).rejects.toMatchObject({ code: 'session_revoked' });
		const none = setup();
		none.server.answer(ME, failed(401, 'unauthorized'));
		await expect(none.session.send(getMe())).rejects.toMatchObject({ code: 'unauthorized' });
		expect([...server.callsTo(REFRESH), ...none.server.callsTo(REFRESH)]).toEqual([]);
		expect(none.server.calls).toEqual([{ path: ME, session: undefined }]);
	});
});

describe('an authorized call answered session_revoked', () => {
	it('forgets the session, whose account no longer exists, without renewing it', async () => {
		const { session, server, states, kept } = setup(sessionToken());
		server.answer(ME, failed(401, 'session_revoked'));
		await expect(session.send(getMe())).rejects.toMatchObject({
			status: 401,
			code: 'session_revoked',
		});
		expect(session.state).toBeNull();
		expect(kept()).toBeUndefined();
		expect(states.at(-1)).toBeNull();
		expect(server.callsTo(REFRESH)).toEqual([]);
	});

	it('forgets it whichever call it is, a retry after a renewal included', async () => {
		const profile = setup(sessionToken());
		profile.server.answer('/api/account/profile', failed(401, 'session_revoked'));
		await expect(
			profile.session.replaceWith(changeProfile({ nickname: 'Sol' })),
		).rejects.toMatchObject({ code: 'session_revoked' });
		expect(profile.kept()).toBeUndefined();
		const retried = setup(sessionToken());
		retried.server.answer(ME, failed(401, 'unauthorized'), failed(401, 'session_revoked'));
		retried.server.answer(REFRESH, renewed(sessionToken()));
		await expect(retried.session.send(getMe())).rejects.toMatchObject({ code: 'session_revoked' });
		expect(retried.session.state).toBeNull();
		expect(retried.kept()).toBeUndefined();
	});

	it('forgets nothing when a sign-in replaced the session meanwhile', async () => {
		const signedIn = sessionToken();
		const { session, server, kept } = setup(sessionToken());
		const late = deferred<Answer>();
		server.answer(ME, () => late.promise);
		server.answer('/api/auth/guest', renewed(signedIn));
		const call = session.send(getMe());
		await session.replaceWith(signInAsGuest('Luna'));
		late.resolve(failed(401, 'session_revoked'));
		await expect(call).rejects.toMatchObject({ code: 'session_revoked' });
		expect(kept()).toBe(signedIn);
		expect(session.state).not.toBeNull();
	});

	it('forgets nothing when a renewal replaced the session meanwhile', async () => {
		const next = sessionToken();
		const { session, server, kept } = setup(sessionToken());
		const late = deferred<Answer>();
		server.answer(ME, () => late.promise);
		server.answer(REFRESH, renewed(next));
		const call = session.send(getMe());
		await session.start();
		late.resolve(failed(401, 'session_revoked'));
		await expect(call).rejects.toMatchObject({ code: 'session_revoked' });
		expect(kept()).toBe(next);
		expect(session.state).not.toBeNull();
	});
});

describe('a new session from a call', () => {
	it('replaces the session, and resolves with the whole answer', async () => {
		const next = sessionToken(24, { did: '123' });
		const { session, server, kept } = setup();
		const user = { ...USER, kind: 'user' } as const;
		server.answer('/api/auth/discord', {
			status: 200,
			body: { session: next, user, discordAccessToken: 'discord' },
		});
		const login = await session.replaceWith(signInWithDiscordActivity('code'));
		expect(login.discordAccessToken).toBe('discord');
		expect(session.state?.user).toEqual(user);
		expect(session.state?.claims.did).toBe('123');
		expect(kept()).toBe(next);
	});

	it('is sent with the session when the call takes one', async () => {
		const old = sessionToken();
		const { session, server } = setup(old);
		server.answer('/api/account/profile', renewed(sessionToken(), { ...USER, name: 'Sol' }));
		await session.replaceWith(changeProfile({ nickname: 'Sol' }));
		expect(server.calls).toEqual([{ path: '/api/account/profile', session: old }]);
		expect(session.state?.user.name).toBe('Sol');
	});

	it('changes the new account first, with its session, and keeps the session that change answers', async () => {
		const guest = sessionToken();
		const dressed = sessionToken(24, { ch: 'pink.bow.sky' });
		const { session, server, states, kept } = setup();
		server.answer('/api/auth/guest', renewed(guest));
		server.answer('/api/account/profile', renewed(dressed, { ...USER, character: 'pink.bow.sky' }));
		const login = await session.replaceWith(
			signInAsGuest('Luna'),
			changeProfile({ character: 'pink.bow.sky' }),
		);
		expect(server.calls).toEqual([
			{ path: '/api/auth/guest', session: undefined },
			{ path: '/api/account/profile', session: guest },
		]);
		expect(login.session).toBe(guest);
		expect(kept()).toBe(dressed);
		// Nothing heard of the account before it wore the change.
		expect(states.map((state) => state?.user.character ?? null)).toEqual([null, 'pink.bow.sky']);
		expect(states[0]).toBeNull();
	});

	it('keeps the new session as it came where the change after it fails, or doesn’t answer a session', async () => {
		for (const answer of [failed(429, 'too_many_changes'), renewed('not a session')]) {
			const guest = sessionToken();
			const { session, server, kept } = setup();
			server.answer('/api/auth/guest', renewed(guest));
			server.answer('/api/account/profile', answer);
			await session.replaceWith(
				signInAsGuest('Luna'),
				changeProfile({ character: 'pink.bow.sky' }),
			);
			expect(kept()).toBe(guest);
			expect(session.state?.user).toEqual(USER);
		}
		const unreachable = setup();
		unreachable.server.answer('/api/auth/guest', renewed(sessionToken()));
		unreachable.server.answer('/api/account/profile', () => {
			throw new TypeError('Failed to fetch');
		});
		await unreachable.session.replaceWith(
			signInAsGuest('Luna'),
			changeProfile({ character: 'pink.bow.sky' }),
		);
		expect(unreachable.session.state?.user).toEqual(USER);
	});

	it('sends no change after a call that failed', async () => {
		const { session, server, kept } = setup();
		server.answer('/api/auth/guest', failed(400, 'bad_nickname'));
		await expect(
			session.replaceWith(signInAsGuest(' '), changeProfile({ character: 'pink.bow.sky' })),
		).rejects.toMatchObject({ code: 'bad_nickname' });
		expect(server.callsTo('/api/account/profile')).toEqual([]);
		expect(kept()).toBeUndefined();
	});

	it('fails, and keeps the session as it was, when the answer’s token isn’t a session', async () => {
		const old = sessionToken();
		const { session, server, kept } = setup(old);
		server.answer('/api/account/profile', renewed('not a session'));
		await expect(session.replaceWith(changeProfile({ nickname: 'Sol' }))).rejects.toThrow(
			ProtocolError,
		);
		expect(kept()).toBe(old);
	});
});

describe('logging out on this device', () => {
	it('forgets the session', () => {
		const { session, states, kept } = setup(sessionToken());
		session.logOut();
		expect(session.state).toBeNull();
		expect(kept()).toBeUndefined();
		expect(states.at(-1)).toBeNull();
	});

	it('drops a renewal that comes back after it', async () => {
		const { session, server, states, kept } = setup(sessionToken());
		const refresh = deferred<Answer>();
		server.answer(REFRESH, () => refresh.promise);
		const started = session.start();
		session.logOut();
		refresh.resolve(renewed(sessionToken()));
		await expect(started).resolves.toBe(false);
		expect(session.state).toBeNull();
		expect(kept()).toBeUndefined();
		expect(states).toHaveLength(2);
	});

	it('drops a new session from a call that comes back after it', async () => {
		const { session, server, kept } = setup(sessionToken());
		const profile = deferred<Answer>();
		server.answer('/api/account/profile', () => profile.promise);
		const changed = session.replaceWith(changeProfile({ nickname: 'Sol' }));
		await new Promise((resolve) => setTimeout(resolve, 0));
		session.logOut();
		profile.resolve(renewed(sessionToken(), { ...USER, name: 'Sol' }));
		await expect(changed).resolves.toMatchObject({ user: { name: 'Sol' } });
		expect(session.state).toBeNull();
		expect(kept()).toBeUndefined();
	});
});

describe('a renewal of a session replaced meanwhile', () => {
	it('is dropped, and the new session stays', async () => {
		const signedIn = sessionToken(24, { did: '123' });
		const { session, server, kept } = setup(sessionToken());
		const refresh = deferred<Answer>();
		server.answer(REFRESH, () => refresh.promise);
		server.answer('/api/auth/discord', {
			status: 200,
			body: { session: signedIn, user: USER, discordAccessToken: 'discord' },
		});
		const started = session.start();
		await session.replaceWith(signInWithDiscordActivity('code'));
		refresh.resolve(renewed(sessionToken()));
		await expect(started).resolves.toBe(true);
		expect(kept()).toBe(signedIn);
	});

	it('forgets nothing when it finds the old one dead', async () => {
		const signedIn = sessionToken();
		const { session, server, kept } = setup(sessionToken());
		const refresh = deferred<Answer>();
		server.answer(REFRESH, () => refresh.promise);
		server.answer('/api/auth/guest', renewed(signedIn));
		const started = session.start();
		await session.replaceWith(signInAsGuest('Luna'));
		refresh.resolve(failed(401, 'session_revoked'));
		await expect(started).resolves.toBe(true);
		expect(kept()).toBe(signedIn);
	});
});

describe('renewBeforeTicket', () => {
	it('renews a session with fewer than 12 hours left before its exp', async () => {
		const old = sessionToken(11);
		const next = sessionToken();
		const { session, server, kept } = setup(old);
		server.answer(REFRESH, renewed(next));
		await expect(session.renewBeforeTicket()).resolves.toBe(true);
		expect(server.calls).toEqual([{ path: REFRESH, session: old }]);
		expect(kept()).toBe(next);
	});

	it('leaves a session with 12 hours or more left as it is', async () => {
		const { session, server } = setup(sessionToken(12));
		await expect(session.renewBeforeTicket()).resolves.toBe(true);
		expect(server.calls).toEqual([]);
	});

	it('says there’s no session when there’s none, or the renewal finds it dead', async () => {
		await expect(setup().session.renewBeforeTicket()).resolves.toBe(false);
		const { session, server } = setup(sessionToken(1));
		server.answer(REFRESH, failed(401, 'session_expired'));
		await expect(session.renewBeforeTicket()).resolves.toBe(false);
	});
});
