// A session token's claims, read from its payload without verifying it: the server verifies it.
import { number, object, oneOf, string, type Reader } from './parse';
import { ACCOUNT_KINDS, type AccountKind } from './user';

/** A snapshot of the account when the session was issued. Times are in seconds, as in any JWT. */
export interface SessionClaims {
	readonly aud: 'session';
	/** The player's id. */
	readonly sub: string;
	/** The nickname. */
	readonly name: string;
	readonly kind: AccountKind;
	/** The avatar key; missing for the initial. */
	readonly av?: string;
	/** The 3D character's key; missing when none was chosen. */
	readonly ch?: string;
	/** The level; missing for 1. */
	readonly lvl?: number;
	/** Present when the session came from a Discord sign-in. */
	readonly did?: string;
	/**
	 * The terms version the account last accepted, while the server still takes it: missing, it
	 * hasn't accepted one the server takes. It may be earlier than this app's, or later.
	 */
	readonly consent?: string;
	/** A revocation counter, opaque to the app. */
	readonly ver?: number;
	/** Until when the session can be renewed. */
	readonly rexp?: number;
	/** Until when the session works. */
	readonly exp: number;
}

const sessionClaims: Reader<SessionClaims> = object((claims) => ({
	aud: claims.required('aud', oneOf(['session'])),
	sub: claims.required('sub', string),
	name: claims.required('name', string),
	kind: claims.required('kind', oneOf(ACCOUNT_KINDS)),
	...claims.optional('av', string),
	...claims.optional('ch', string),
	...claims.optional('lvl', number),
	...claims.optional('did', string),
	...claims.optional('consent', string),
	...claims.optional('ver', number),
	...claims.optional('rexp', number),
	exp: claims.required('exp', number),
}));

const BASE64URL = /^[A-Za-z0-9_-]+$/;

/** The claims of a session token, or undefined for a token that isn't one, which never throws. */
export function readSessionClaims(token: string): SessionClaims | undefined {
	const parts = token.split('.');
	const payload = parts[1];
	if (parts.length !== 3 || payload === undefined || !BASE64URL.test(payload)) return undefined;
	try {
		return sessionClaims(JSON.parse(decodeBase64Url(payload)), 'claims');
	} catch {
		return undefined;
	}
}

// atob gives one character per byte, and the payload is JSON in UTF-8, which a nickname's
// accents need. Throws on a length or a byte sequence that can't be valid.
function decodeBase64Url(text: string): string {
	const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
	const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
	const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
	return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}
