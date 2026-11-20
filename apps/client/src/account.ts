// The account screen's calls: who the player is, changing their nickname, avatar or character,
// buying what the character wears, unlinking an account, logging out everywhere and deleting the
// account. Each comes back as what
// the screen shows, never as a rejection. A session_revoked says the account no longer exists: the
// session forgets it, and the screen closes.
import { describeFailure, type Failure, type MessageKey, type Session } from '@partydita/core';
import {
	buyItem,
	changeProfile,
	deleteAccount,
	getMe,
	logOutEverywhere,
	unlinkAccount,
	type ApiRequest,
	type BuyErrorCode,
	type Me,
	type ProfileChange,
	type ProfileErrorCode,
	type Provider,
	type PublicUser,
	type Shop,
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
	locked_cosmetic: 'account.lockedCosmetic',
} as const satisfies Partial<Record<ProfileErrorCode, MessageKey>>;

const PROFILE_CODES = [
	'bad_nickname',
	'blocked_word',
	'bad_avatar',
	'bad_character',
	'locked_cosmetic',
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

/** What buying an item came to. */
export type Bought =
	/** Bought: the shop as the server answered it, the item now wearable. */
	| { readonly kind: 'bought'; readonly shop: Shop }
	/**
	 * The shop the player saw was out of date, as bought on another device or with fewer coins than
	 * it said: load it again, and it shows how things stand.
	 */
	| { readonly kind: 'stale' }
	| { readonly kind: 'refused'; readonly text: 'account.buyTryAgain' }
	| Failed;

const BUY_CODES = [
	'owned',
	'not_enough_coins',
	'try_again',
	REVOKED,
] as const satisfies readonly BuyErrorCode[];

/**
 * Buys `item` with the player's coins. An item the shop doesn't sell (`bad_item`) is the app's
 * mistake, and shows as unexpected.
 */
export async function buy(session: Pick<Session, 'send'>, item: string): Promise<Bought> {
	try {
		return { kind: 'bought', shop: await session.send(buyItem(item)) };
	} catch (error) {
		const failure = describeFailure(error, BUY_CODES);
		if (failure.kind !== 'own') return failure;
		if (failure.code === REVOKED) return SIGNED_OUT;
		if (failure.code === 'try_again') return { kind: 'refused', text: 'account.buyTryAgain' };
		return { kind: 'stale' };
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
