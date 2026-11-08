import { ApiError, createApiClient, NetworkError } from '@partydita/core';
import { acceptConsent, acceptPendingSignIn, getMe } from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import { hearOutdated, saysOutdated } from './outdated';

const USER = {
	id: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
	name: 'Luna',
	kind: 'guest',
	avatar: null,
	character: null,
	level: 1,
};
const ME = { user: USER, avatar: { choice: 'initial', photos: [] }, accounts: [] };

/** An API client whose every call the server answers with `status` and `body`. */
const answering = (status: number, body: unknown) =>
	createApiClient(async () => ({ status, text: async () => JSON.stringify(body) }));

describe('saysOutdated', () => {
	it('is true for the server’s consent_outdated', () => {
		expect(saysOutdated(new ApiError(409, { error: 'consent_outdated' }))).toBe(true);
	});

	it('is false for any other failure', () => {
		expect(saysOutdated(new ApiError(409, { error: 'consent_required' }))).toBe(false);
		expect(saysOutdated(new ApiError(503, { error: 'maintenance' }))).toBe(false);
		expect(saysOutdated(new NetworkError())).toBe(false);
		expect(saysOutdated(new Error('consent_outdated'))).toBe(false);
		expect(saysOutdated(undefined)).toBe(false);
	});
});

describe('hearOutdated', () => {
	it('hears consent_outdated from any call, which still fails with it', async () => {
		const onOutdated = vi.fn();
		const api = hearOutdated(answering(409, { error: 'consent_outdated' }), onOutdated);
		const calls = [
			api.send(acceptConsent(), 'a.b.c'),
			api.send(acceptPendingSignIn('pending')),
			api.send(getMe(), 'a.b.c'),
		];
		for (const call of calls) {
			await expect(call).rejects.toMatchObject({ status: 409, code: 'consent_outdated' });
		}
		expect(onOutdated).toHaveBeenCalledTimes(calls.length);
	});

	it('hears nothing from another failure, which fails as it would', async () => {
		const onOutdated = vi.fn();
		const api = hearOutdated(answering(503, { error: 'maintenance' }), onOutdated);
		await expect(api.send(getMe(), 'a.b.c')).rejects.toMatchObject({ code: 'maintenance' });
		expect(onOutdated).not.toHaveBeenCalled();
	});

	it('passes the call, its session and its answer through', async () => {
		const sent: (string | undefined)[] = [];
		const inner = answering(200, ME);
		const api = hearOutdated(
			{
				send: (request, session) => {
					sent.push(session);
					return inner.send(request, session);
				},
			},
			() => {},
		);
		expect(await api.send(getMe(), 'a.b.c')).toEqual(ME);
		expect(sent).toEqual(['a.b.c']);
	});
});
