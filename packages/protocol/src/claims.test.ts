import { describe, expect, it } from 'vitest';
import { readSessionClaims } from './claims';

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const HEADER = base64url('{"alg":"HS256","typ":"JWT"}');

function token(payload: string): string {
	return `${HEADER}.${base64url(payload)}.c2lnbmF0dXJl`;
}

const claims = {
	aud: 'session',
	sub: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
	// Accents and an emoji: UTF-8 over more than one byte, whose base64url has `-` and `_`.
	name: 'Lunáá ñ 🎉??>>',
	kind: 'user',
	av: 'u:1k9xq3zf',
	ch: 'pink.bow.white',
	lvl: 4,
	did: '123456789012345678',
	consent: '2026-10-03',
	ver: 2,
	rexp: 1_789_000_000,
	exp: 1_784_000_000,
};

describe('readSessionClaims', () => {
	it('reads a session token’s claims', () => {
		const session = token(JSON.stringify(claims));
		expect(session.split('.')[1]).toMatch(/[-_]/);
		expect(readSessionClaims(session)).toEqual(claims);
	});

	it('leaves the optional claims missing when the token lacks them', () => {
		const { aud, sub, name, kind, exp } = claims;
		const read = readSessionClaims(token(JSON.stringify({ aud, sub, name, kind, exp })));
		expect(read).toEqual({ aud, sub, name, kind, exp });
		expect(read && 'consent' in read).toBe(false);
	});

	it('ignores claims it doesn’t know', () => {
		const read = readSessionClaims(token(JSON.stringify({ ...claims, iat: 1, jti: 'x' })));
		expect(read).toEqual(claims);
	});

	it('gives no claims for a malformed token, without throwing', () => {
		const malformed = [
			'',
			'not a token',
			`${HEADER}.${base64url(JSON.stringify(claims))}`,
			`${token(JSON.stringify(claims))}.extra`,
			`${HEADER}..c2ln`,
			`${HEADER}.e30+.c2ln`,
			`${HEADER}.a.c2ln`,
			token('not json'),
			token('null'),
			token(JSON.stringify({ ...claims, aud: 'ticket' })),
			token(JSON.stringify({ ...claims, exp: '1784000000' })),
			token(JSON.stringify({ ...claims, lvl: null })),
			token(JSON.stringify({ ...claims, ch: null })),
			// A byte that can't start a UTF-8 character.
			`${HEADER}.${btoa('ÿ').replace(/=+$/, '')}.c2ln`,
		];
		for (const session of malformed) expect(readSessionClaims(session)).toBeUndefined();
	});
});
