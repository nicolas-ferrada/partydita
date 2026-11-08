import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import {
	parseAuthResult,
	REFRESH_ERROR_CODES,
	refreshSession,
	type RefreshErrorCode,
} from './session';

const user = {
	id: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
	name: 'Luna',
	kind: 'guest',
	avatar: null,
	character: null,
	level: 1,
};

describe('parseAuthResult', () => {
	it('reads a sign-in’s answer', () => {
		expect(parseAuthResult({ session: 'a.b.c', user })).toEqual({ session: 'a.b.c', user });
		const withAvatar = { ...user, kind: 'user', avatar: 'u:1k9xq3zf', level: 4 };
		expect(parseAuthResult({ session: 'a.b.c', user: withAvatar }).user).toEqual(withAvatar);
	});

	it('ignores fields it doesn’t know, at any depth', () => {
		const result = parseAuthResult({
			session: 'a.b.c',
			user: { ...user, founder: true },
			expiresIn: 86400,
		});
		expect(result).toEqual({ session: 'a.b.c', user });
	});

	it('refuses an off-shape answer', () => {
		const offShape = [
			undefined,
			'a.b.c',
			{ user },
			{ session: 'a.b.c' },
			{ session: 'a.b.c', user: { ...user, kind: 'admin' } },
			{ session: 'a.b.c', user: { ...user, level: '1' } },
			// The avatar and the character are always present, null for none.
			{ session: 'a.b.c', user: { id: user.id, name: 'Luna', kind: 'guest', level: 1 } },
			{ session: 'a.b.c', user: { ...user, character: undefined } },
			{ session: 'a.b.c', user: { ...user, character: 7 } },
		];
		for (const body of offShape) expect(() => parseAuthResult(body)).toThrow(ProtocolError);
	});
});

describe('refreshSession', () => {
	it('renews with the session, and lists the codes that kill it', () => {
		const request = refreshSession();
		expect(request).toMatchObject({
			method: 'POST',
			path: '/api/auth/refresh',
			session: 'required',
		});
		expect(request.body).toBeUndefined();
		const dead: RefreshErrorCode = 'session_expired';
		// @ts-expect-error: a renewal never answers it.
		const other: RefreshErrorCode = 'login_expired';
		expect(REFRESH_ERROR_CODES).toContain(dead);
		expect(REFRESH_ERROR_CODES).not.toContain(other);
	});
});
