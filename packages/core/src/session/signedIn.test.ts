import { CONSENT_VERSION, type PublicUser, type SessionClaims } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { signedIn, userOf } from './signedIn';

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function token(claims: object): string {
	return `${base64url('{"alg":"HS256"}')}.${base64url(JSON.stringify(claims))}.c2ln`;
}

/** The claims every session has. */
const plain: SessionClaims = {
	aud: 'session',
	sub: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
	name: 'Luna',
	kind: 'user',
	exp: 1_784_000_000,
};

const claims: SessionClaims = {
	...plain,
	av: 'p:bee',
	ch: 'pink.bow.white',
	lvl: 4,
	consent: CONSENT_VERSION,
};

describe('userOf', () => {
	it('reads the player from a session’s claims', () => {
		expect(userOf(claims)).toEqual({
			id: claims.sub,
			name: 'Luna',
			kind: 'user',
			avatar: 'p:bee',
			character: 'pink.bow.white',
			level: 4,
		});
	});

	it('gives the initial, no character and level 1 where the claims leave them out', () => {
		expect(userOf(plain)).toMatchObject({ avatar: null, character: null, level: 1 });
	});
});

describe('signedIn', () => {
	it('reads the player and the claims of a session token', () => {
		expect(signedIn(token(claims))).toEqual({ user: userOf(claims), claims, consent: true });
	});

	it('takes the player as the server answered them over the claims’ snapshot', () => {
		const user: PublicUser = { ...userOf(claims), name: 'Sol', level: 5 };
		expect(signedIn(token(claims), user)?.user).toBe(user);
	});

	it('tells a session without the current terms’ acceptance', () => {
		expect(signedIn(token(plain))?.consent).toBe(false);
		expect(signedIn(token({ ...claims, consent: '2020-01-01' }))?.consent).toBe(false);
	});

	it('gives nothing for a token that isn’t a session', () => {
		expect(signedIn('')).toBeUndefined();
		expect(signedIn('a.b.c')).toBeUndefined();
		expect(signedIn(token({ ...claims, aud: 'ticket' }))).toBeUndefined();
	});
});
