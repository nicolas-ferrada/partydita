// "Accept and play" on the entry: creates a guest with the player's nickname, in the press that
// accepts the terms, wearing the character the entry showed them where it showed one, and keeps its
// session. A failure says what the entry shows instead.
import { describeFailure, type Failure, type MessageKey, type Session } from '@partydita/core';
import {
	GUEST_ERROR_CODES,
	signInAsGuest,
	type ApiRequest,
	type Arrival,
	type AuthResult,
	type GuestErrorCode,
} from '@partydita/protocol';

/** Why the server refused a nickname, as the field says it. */
const REFUSALS = {
	bad_nickname: 'entry.badNickname',
	blocked_word: 'entry.blockedWord',
} as const satisfies Partial<Record<GuestErrorCode, MessageKey>>;

export type Refusal = (typeof REFUSALS)[keyof typeof REFUSALS];

/** What a press of "Accept and play" came to. */
export type GuestEntry =
	/** The guest is in, and the session keeps them. */
	| { readonly kind: 'in' }
	/** The server is in maintenance: its screen shows, and its "Try again" presses again. */
	| { readonly kind: 'maintenance' }
	/** The server refused the nickname: the player can change it and press again. */
	| { readonly kind: 'refused'; readonly text: Refusal }
	/** The terms this version sends aren't the current ones: it's out of date. */
	| { readonly kind: 'outdated' }
	/** A failure any call can meet, shown where the button is. */
	| Extract<Failure, { kind: 'note' }>;

const IN: GuestEntry = { kind: 'in' };
const OUTDATED: GuestEntry = { kind: 'outdated' };

/**
 * Signs in as a guest named `nickname`, with the version of the terms the player accepts, where they
 * play and the source of the link that brought them (`arrival`), and keeps the new session: where
 * the entry showed the player a character, once `dressed`, the profile change that saves it, has
 * saved it on the new account. Never rejects: a failure comes back as what it shows, and the
 * change's is none, the guest being in, as their id dresses them.
 */
export async function enterAsGuest(
	session: Pick<Session, 'replaceWith'>,
	nickname: string,
	arrival: Arrival,
	dressed?: ApiRequest<AuthResult, string>,
): Promise<GuestEntry> {
	try {
		await session.replaceWith(signInAsGuest(nickname, arrival), dressed);
		return IN;
	} catch (error) {
		const failure = describeFailure(error, GUEST_ERROR_CODES);
		if (failure.kind !== 'own') return failure;
		// Every request carries this version's consent, so the server asking for it means a newer one.
		if (failure.code === 'consent_required') return OUTDATED;
		return { kind: 'refused', text: REFUSALS[failure.code] };
	}
}
