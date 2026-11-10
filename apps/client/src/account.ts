// The account screen's calls: who the player is, changing their nickname, avatar or character,
// unlinking an account, a new OBS link, logging out everywhere and deleting the account. Each comes
// back as what the screen shows, never as a rejection. A session_revoked says the account no longer
// exists: the session forgets it, and the screen closes.
import { describeFailure, type Failure, type MessageKey, type Session } from '@partydita/core';
import {
	changeProfile,
	deleteAccount,
	getMe,
	getObsKey,
	logOutEverywhere,
	unlinkAccount,
	type ApiRequest,
	type Me,
	type ObsKeyErrorCode,
	type ProfileChange,
	type ProfileErrorCode,
	type Provider,
	type PublicUser,
	type UnlinkErrorCode,
} from '@partydita/protocol';

/** What every call can come to besides its own outcomes. */
export type Failed =
	/** The server is in maintenance: its screen shows, and its "Try again" runs the step again. */
	| Extract<Failure, { kind: 'maintenance' }>
	/** The account no longer exists, and the session is forgotten: the screen closes. */
	| { readonly kind: 'signedOut' }
	/** A failure any call can meet, shown where the action was. */
	| Extract<Failure, { kind: 'note' }>;

const SIGNED_OUT = { kind: 'signedOut' } as const;
const REVOKED = 'session_revoked';

/** What loading the account came to. */
export type Loaded = { readonly kind: 'loaded'; readonly me: Me } | Failed;

/** Loads who the player is, their avatar's choices and their linked accounts. */
export async function loadMe(session: Pick<Session, 'send'>): Promise<Loaded> {
	try {
		return { kind: 'loaded', me: await session.send(getMe()) };
	} catch (error) {
		const failure = describeFailure(error, [REVOKED]);
		return failure.kind === 'own' ? SIGNED_OUT : failure;
	}
}

/**
 * Why the server refused a profile change, as the screen says it where the player changed it. A
 * change that sends nothing (`nothing_to_change`) is the app's mistake, and shows as unexpected.
 */
const PROFILE_REFUSALS = {
	bad_nickname: 'account.badNickname',
	blocked_word: 'account.blockedWord',
	bad_avatar: 'account.badAvatar',
	bad_character: 'account.badCharacter',
} as const satisfies Partial<Record<ProfileErrorCode, MessageKey>>;

const PROFILE_CODES = [
	'bad_nickname',
	'blocked_word',
	'bad_avatar',
	'bad_character',
	REVOKED,
] as const satisfies readonly ProfileErrorCode[];

export type ProfileRefusal = (typeof PROFILE_REFUSALS)[keyof typeof PROFILE_REFUSALS];

/** What a profile change came to. */
export type ProfileSave =
	/** Saved, and the session keeps the new one: the player as the server answered them. */
	| { readonly kind: 'saved'; readonly user: PublicUser }
	| { readonly kind: 'refused'; readonly text: ProfileRefusal }
	| Failed;

/** Changes the nickname, the avatar or the character, and keeps the session the server answers. */
export async function saveProfile(
	session: Pick<Session, 'replaceWith'>,
	change: ProfileChange,
): Promise<ProfileSave> {
	try {
		const { user } = await session.replaceWith(changeProfile(change));
		return { kind: 'saved', user };
	} catch (error) {
		const failure = describeFailure(error, PROFILE_CODES);
		if (failure.kind !== 'own') return failure;
		if (failure.code === REVOKED) return SIGNED_OUT;
		return { kind: 'refused', text: PROFILE_REFUSALS[failure.code] };
	}
}

/**
 * Why the server didn't unlink an account, as the screen says it. A provider the server can't read
 * (`bad_provider`) is the app's mistake, and shows as unexpected.
 */
const UNLINK_REFUSALS = {
	not_linked: 'account.notLinked',
	last_account: 'account.lastAccount',
} as const satisfies Partial<Record<UnlinkErrorCode, MessageKey>>;

const UNLINK_CODES = [
	'not_linked',
	'last_account',
	REVOKED,
] as const satisfies readonly UnlinkErrorCode[];

export type UnlinkRefusal = (typeof UNLINK_REFUSALS)[keyof typeof UNLINK_REFUSALS];

/** What unlinking an account came to. */
export type Unlinked =
	/** Unlinked, and the session keeps the new one. */
	| { readonly kind: 'unlinked' }
	| { readonly kind: 'refused'; readonly text: UnlinkRefusal }
	| Failed;

/** Unlinks `provider` from the account, and keeps the session the server answers. */
export async function unlink(
	session: Pick<Session, 'replaceWith'>,
	provider: Provider,
): Promise<Unlinked> {
	try {
		await session.replaceWith(unlinkAccount(provider));
		return { kind: 'unlinked' };
	} catch (error) {
		const failure = describeFailure(error, UNLINK_CODES);
		if (failure.kind !== 'own') return failure;
		if (failure.code === REVOKED) return SIGNED_OUT;
		return { kind: 'refused', text: UNLINK_REFUSALS[failure.code] };
	}
}

/** What asking for a new OBS link came to: made, so that the old link stops working, or a failure. */
export type NewObsLink = { readonly kind: 'made' } | Failed;

const OBS_LINK_CODES = ['no_profile', REVOKED] as const satisfies readonly (
	ObsKeyErrorCode | typeof REVOKED
)[];

/**
 * Makes the player's OBS link anew, so that the source made with the old one stops working. The new
 * key goes nowhere: the camera asks for it again. Too many new links lately wait as every
 * `too_many_*` does, and a `no_profile` says the account no longer exists, as a `session_revoked`
 * does: the session is forgotten.
 */
export async function newObsLink(session: Pick<Session, 'send' | 'logOut'>): Promise<NewObsLink> {
	try {
		await session.send(getObsKey({ reset: true }));
		return { kind: 'made' };
	} catch (error) {
		const failure = describeFailure(error, OBS_LINK_CODES);
		if (failure.kind !== 'own') return failure;
		// A session_revoked had the session forget itself already.
		if (failure.code === 'no_profile') session.logOut();
		return SIGNED_OUT;
	}
}

/**
 * What logging out everywhere, or deleting the account, came to: done, and the device forgot the
 * session, so the screen closes, or a failure.
 */
export type Ended = { readonly kind: 'ended' } | Failed;

const ENDED = { kind: 'ended' } as const;

/** Sends a call that ends the account's sessions, and then forgets this device's. */
async function end(
	session: Pick<Session, 'send' | 'logOut'>,
	request: ApiRequest<void, string>,
): Promise<Ended> {
	try {
		await session.send(request);
	} catch (error) {
		const failure = describeFailure(error, [REVOKED]);
		return failure.kind === 'own' ? SIGNED_OUT : failure;
	}
	// As a logout, so that a renewal still on its way doesn't bring the session back.
	session.logOut();
	return ENDED;
}

/**
 * Logs out everywhere: no session issued before now can be renewed, so the other devices are out
 * once theirs run out, and this device forgets its own at once.
 */
export function logOutAll(session: Pick<Session, 'send' | 'logOut'>): Promise<Ended> {
	return end(session, logOutEverywhere());
}

/** Deletes the account and everything in it, for good, and the device forgets the session. */
export function eraseAccount(session: Pick<Session, 'send' | 'logOut'>): Promise<Ended> {
	return end(session, deleteAccount());
}
