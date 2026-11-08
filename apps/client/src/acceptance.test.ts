import { createApiClient, createSession, type Fetch } from '@partydita/core';
import { acceptPendingSignIn, CONSENT_VERSION, type PublicUser } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { acceptTerms } from './acceptance';

const USER: PublicUser = {
	id: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
	name: 'Luna',
	kind: 'user',
	avatar: null,
	level: 1,
};

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const TOKEN = `${base64url('{"alg":"HS256"}')}.${base64url(
	JSON.stringify({
		aud: 'session',
		sub: USER.id,
		name: USER.name,
		kind: USER.kind,
		consent: CONSENT_VERSION,
		exp: 1_784_000_000,
	}),
)}.c2ln`;

/** A session with no player yet, whose server answers every call with `status` and `body`. */
function setup(status: number | undefined, body?: unknown) {
	const fetch: Fetch = async () => {
		if (status === undefined) throw new TypeError('Failed to fetch');
		return { status, text: async () => (body === undefined ? '' : JSON.stringify(body)) };
	};
	return createSession({ api: createApiClient(fetch), identity: { available: false } });
}

describe('acceptTerms', () => {
	it('keeps the session the call answers', async () => {
		const session = setup(200, { session: TOKEN, user: USER });
		await expect(acceptTerms(session, acceptPendingSignIn('pending'))).resolves.toEqual({
			kind: 'in',
		});
		expect(session.state).toMatchObject({ user: USER, consent: true });
	});

	it('says the pending sign-in ran out, or this version is out of date', async () => {
		for (const [code, kind] of [
			['login_expired', 'expired'],
			['consent_outdated', 'outdated'],
		]) {
			const session = setup(code === 'login_expired' ? 401 : 409, { error: code });
			await expect(acceptTerms(session, acceptPendingSignIn('pending'))).resolves.toEqual({ kind });
			expect(session.state).toBeNull();
		}
	});

	it('shows any other failure as every call does', async () => {
		const cases: [number | undefined, unknown, object][] = [
			[503, { error: 'maintenance' }, { kind: 'maintenance' }],
			[429, { error: 'too_many_requests' }, { kind: 'note', text: 'failure.wait', retry: false }],
			[500, { error: 'internal' }, { kind: 'note', text: 'failure.unexpected', retry: true }],
			[undefined, undefined, { kind: 'note', text: 'failure.offline', retry: true }],
		];
		for (const [status, body, shown] of cases) {
			const session = setup(status, body);
			await expect(acceptTerms(session, acceptPendingSignIn())).resolves.toEqual(shown);
		}
	});
});
