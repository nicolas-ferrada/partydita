// The signed-in player, as a session token says, or as a sign-in answers them.
import {
	hasConsent,
	readSessionClaims,
	type PublicUser,
	type SessionClaims,
} from '@partydita/protocol';

/** A signed-in player: a snapshot, replaced whole by the next one. */
export interface SignedIn {
	readonly user: PublicUser;
	readonly claims: SessionClaims;
	/** Whether the session carries the acceptance of this app's terms. */
	readonly consent: boolean;
}

/**
 * The player a session token names, with `user` as the server answered them, else as its claims
 * say. Undefined for a token that isn't a session.
 */
export function signedIn(token: string, user?: PublicUser): SignedIn | undefined {
	const claims = readSessionClaims(token);
	if (!claims) return undefined;
	return { user: user ?? userOf(claims), claims, consent: hasConsent(claims) };
}

/**
 * The player as a session's claims say, which leave out an initial's avatar, a character not chosen
 * and a level of 1.
 */
export function userOf(claims: SessionClaims): PublicUser {
	return {
		id: claims.sub,
		name: claims.name,
		kind: claims.kind,
		avatar: claims.av ?? null,
		character: claims.ch ?? null,
		level: claims.lvl ?? 1,
	};
}
