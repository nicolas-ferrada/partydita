// "Accept and play" on the entry: creates a guest with the player's nickname, in the press that
// accepts the terms, wearing the character the entry showed them where it showed one, and keeps its
// session; where the start that then gets them in looks for a public room, the same request asks
// for it, and the start is handed the one it brings. A failure says what the entry shows instead.
import { describeFailure, type Failure, type MessageKey, type Session } from '@partydita/core';
import {
	GUEST_ERROR_CODES,
	signInAsGuest,
	type Arrival,
	type GuestErrorCode,
} from '@partydita/protocol';
import type { Rooms } from './rooms';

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

/** What the guest starts with, besides their nickname. */
export interface EntryStart {
	/** The key of the character the entry showed them, which they're made wearing. */
	readonly character?: string | undefined;
	/** The start that gets them in, which says whether it looks for a public room, and takes it. */
	readonly rooms?: Pick<Rooms, 'publicStart' | 'startIn'> | undefined;
}

const IN: GuestEntry = { kind: 'in' };
const OUTDATED: GuestEntry = { kind: 'outdated' };

/**
 * Signs in as a guest named `nickname`, with the version of the terms the player accepts, where they
 * play and the source of the link that brought them (`arrival`), wearing `start`'s character, and
 * keeps the new session. Where `start`'s rooms would look for a public room, the request asks for
 * it, and they're handed the one its answer brings before the session that lets the player in is
 * kept. Never rejects: a failure comes back as what it shows.
 */
export async function enterAsGuest(
	session: Pick<Session, 'replaceWith'>,
	nickname: string,
	arrival: Arrival,
	{ character, rooms }: EntryStart = {},
): Promise<GuestEntry> {
	const publicRoom = rooms?.publicStart();
	const answer = session.replaceWith(signInAsGuest(nickname, arrival, { character, publicRoom }));
	if (publicRoom !== undefined) {
		rooms?.startIn(
			answer.then(
				(result) => result.room,
				() => undefined,
			),
		);
	}
	try {
		await answer;
		return IN;
	} catch (error) {
		const failure = describeFailure(error, GUEST_ERROR_CODES);
		if (failure.kind !== 'own') return failure;
		// Every request carries this version's consent, so the server asking for it means a newer one.
		if (failure.code === 'consent_required') return OUTDATED;
		return { kind: 'refused', text: REFUSALS[failure.code] };
	}
}
