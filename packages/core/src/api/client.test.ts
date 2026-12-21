import {
	checkHealth,
	CONSENT_VERSION,
	getMe,
	getRoomTicket,
	logOutEverywhere,
	myRoom,
	ProtocolError,
	refreshSession,
	signInAsGuest,
	signInWithDiscordActivity,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createApiClient, type HttpRequest, type HttpResponse } from './client';
import { ApiError, NetworkError } from './errors';

// The client never reads a session, so any text stands for one.
const SESSION = 'the-session.of-this.test';
const ID = '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11';
const NICKNAME = 'Lunáá';
const USER = { id: ID, name: NICKNAME, kind: 'guest', avatar: null, character: null, level: 1 };

/** A server that answers every call with `status` and `body`, raw text as it is, recording each. */
function answering(status: number, body: unknown = '') {
	const sent: { path: string; request: HttpRequest }[] = [];
	const text = typeof body === 'string' ? body : JSON.stringify(body);
	const api = createApiClient(async (path, request): Promise<HttpResponse> => {
		sent.push({ path, request });
		return { status, text: async () => text };
	});
	return { api, sent };
}

/** Every way a call can fail, each with the session, the player's id and nickname at hand. */
function failures(): Promise<unknown>[] {
	const offShape = { session: SESSION, user: { ...USER, kind: 'admin' } };
	return [
		answering(400, { error: 'bad_nickname', echo: NICKNAME }).api.send(signInAsGuest(NICKNAME)),
		answering(409, { error: 'consent_required', pending: SESSION }).api.send(
			signInWithDiscordActivity('code'),
		),
		answering(401, { error: 'unauthorized' }).api.send(getMe(), SESSION),
		answering(200, offShape).api.send(refreshSession(), SESSION),
		answering(200, `{"session":"${SESSION}","user":{"name":"${NICKNAME}"`).api.send(
			refreshSession(),
			SESSION,
		),
		answering(502, `<html>${ID} ${NICKNAME}</html>`).api.send(getMe(), SESSION),
		createApiClient(() => Promise.reject(new TypeError(`Failed to fetch ${SESSION}`))).send(
			getMe(),
			SESSION,
		),
		createApiClient(async () => ({
			status: 200,
			text: () => Promise.reject(new TypeError(`${NICKNAME} dropped`)),
		})).send(getMe(), SESSION),
	];
}

describe('createApiClient', () => {
	it('sends a call to its path on the page’s origin, with its body as JSON', async () => {
		const { api, sent } = answering(200, { session: SESSION, user: USER });
		await api.send(signInAsGuest(NICKNAME));
		expect(sent).toEqual([
			{
				path: '/api/auth/guest',
				request: {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ nickname: NICKNAME, consent: CONSENT_VERSION }),
				},
			},
		]);
	});

	it('sends the session in the Authorization header, never in the URL', async () => {
		const { api, sent } = answering(204);
		await api.send(logOutEverywhere(), SESSION);
		expect(sent[0]?.request).toEqual({
			method: 'POST',
			headers: { Authorization: `Bearer ${SESSION}` },
		});
		expect(sent[0]?.path).not.toContain(SESSION);
	});

	it('sends no session to a call that takes none', async () => {
		const { api, sent } = answering(200, { ok: true, version: '1' });
		await api.send(checkHealth(), SESSION);
		expect(sent[0]?.request.headers).toEqual({});
	});

	it('resolves with what a success answers, checked, and without the fields it doesn’t know', async () => {
		const { api } = answering(200, { session: SESSION, user: { ...USER, founder: true }, x: 1 });
		await expect(api.send(refreshSession(), SESSION)).resolves.toEqual({
			session: SESSION,
			user: USER,
		});
	});

	it('resolves a 204 with nothing', async () => {
		await expect(answering(204).api.send(logOutEverywhere(), SESSION)).resolves.toBeUndefined();
	});

	it('rejects with the status and the code of an error the server answers', async () => {
		const error = await answering(503, { error: 'maintenance' })
			.api.send(refreshSession(), SESSION)
			.catch((caught: unknown) => caught);
		expect(error).toBeInstanceOf(ApiError);
		expect(error).toMatchObject({ status: 503, code: 'maintenance' });
		expect((error as ApiError).pending).toBeUndefined();
		expect((error as ApiError).ban).toBeUndefined();
	});

	it('carries a pending sign-in’s token, but not where an error’s fields are copied', async () => {
		const error = await answering(409, { error: 'consent_required', pending: 'pending-token' })
			.api.send(signInWithDiscordActivity('code'))
			.catch((caught: unknown) => caught);
		expect(error).toBeInstanceOf(ApiError);
		expect((error as ApiError).pending).toBe('pending-token');
		expect(JSON.stringify(error)).not.toContain('pending-token');
		expect({ ...(error as ApiError) }).not.toHaveProperty('pending');
	});

	it('carries a suspension, but not where an error’s fields are copied', async () => {
		const until = Date.UTC(2026, 11, 21, 17, 31);
		const error = await answering(403, { error: 'banned', until, reason: 'behavior' })
			.api.send(myRoom('en'), SESSION)
			.catch((caught: unknown) => caught);
		expect(error).toBeInstanceOf(ApiError);
		expect(error).toMatchObject({ status: 403, code: 'banned' });
		expect((error as ApiError).ban).toEqual({ until, reason: 'behavior' });
		expect(JSON.stringify(error)).not.toContain('behavior');
		expect({ ...(error as ApiError) }).not.toHaveProperty('ban');
	});

	it('rejects a banned answer off the API’s shape with a ProtocolError', async () => {
		const error = await answering(403, { error: 'banned', until: 'tomorrow', reason: 'name' })
			.api.send(getRoomTicket('room-1'), SESSION)
			.catch((caught: unknown) => caught);
		expect(error).toBeInstanceOf(ProtocolError);
	});

	it('rejects with a ProtocolError when a success isn’t the API’s shape', async () => {
		const bodies: unknown[] = [
			{ session: SESSION },
			{ session: SESSION, user: { ...USER, level: '1' } },
			[],
			'',
			'{"session":',
			'<html></html>',
		];
		for (const body of bodies) {
			await expect(answering(200, body).api.send(refreshSession(), SESSION)).rejects.toThrow(
				ProtocolError,
			);
		}
	});

	it('rejects with a ProtocolError when an error isn’t the API’s shape', async () => {
		for (const body of ['', '<html>Bad gateway</html>', { message: 'nope' }, { error: 4 }]) {
			await expect(answering(502, body).api.send(getMe(), SESSION)).rejects.toThrow(ProtocolError);
		}
	});

	it('rejects with a NetworkError when the server can’t be reached, or the answer is cut', async () => {
		const unreachable = createApiClient(() => Promise.reject(new TypeError('Failed to fetch')));
		await expect(unreachable.send(getMe(), SESSION)).rejects.toThrow(NetworkError);
		const cut = createApiClient(async () => ({
			status: 200,
			text: () => Promise.reject(new TypeError('network error')),
		}));
		await expect(cut.send(getMe(), SESSION)).rejects.toThrow(NetworkError);
	});

	it('names no session, player id or nickname in any error, nor keeps what it was thrown from', async () => {
		const errors = await Promise.all(failures().map((failure) => failure.catch((e: unknown) => e)));
		expect(errors.map((error) => (error as Error).constructor)).toEqual([
			ApiError,
			ApiError,
			ApiError,
			ProtocolError,
			ProtocolError,
			ProtocolError,
			NetworkError,
			NetworkError,
		]);
		for (const error of errors) {
			const shown = `${String(error)} ${(error as Error).stack ?? ''} ${JSON.stringify(error)}`;
			for (const secret of [SESSION, ID, NICKNAME]) expect(shown).not.toContain(secret);
			expect((error as Error).cause).toBeUndefined();
		}
	});
});
