// The account screen's calls: who the player is, changing their nickname or avatar, and unlinking
// an account. Each comes back as what the screen shows, never as a rejection. A session_revoked
// says the account no longer exists: the session forgets it, and the screen closes.
import { describeFailure, type Failure, type MessageKey, type Session } from '@partydita/core';
import {
	changeProfile,
	getMe,
	unlinkAccount,
	type Me,
	type ProfileChange,
	type ProfileErrorCode,
	type Provider,
	type PublicUser,
	type UnlinkErrorCode,
} from '@partydita/protocol';

/** What every call can come to besides its own outcomes. */
type Failed =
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
} as const satisfies Partial<Record<ProfileErrorCode, MessageKey>>;

const PROFILE_CODES = [
	'bad_nickname',
	'blocked_word',
	'bad_avatar',
	REVOKED,
] as const satisfies readonly ProfileErrorCode[];

export type ProfileRefusal = (typeof PROFILE_REFUSALS)[keyof typeof PROFILE_REFUSALS];

/** What a profile change came to. */
export type ProfileSave =
	/** Saved, and the session keeps the new one: the player as the server answered them. */
	| { readonly kind: 'saved'; readonly user: PublicUser }
	| { readonly kind: 'refused'; readonly text: ProfileRefusal }
	| Failed;

/** Changes the nickname or the avatar, and keeps the session the server answers. */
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
