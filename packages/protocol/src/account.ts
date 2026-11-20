// The account screen's calls: who the player is, changing the nickname, the avatar or the 3D
// character, unlinking a provider, logging out everywhere and deleting the account.
import type { AvatarChoice } from './avatars';
import type { CharacterKey } from './characters';
import { shop, type Shop } from './cosmetics';
import { arrayOf, object, oneOf, parser, string, type Parse } from './parse';
import { PROVIDERS, type Provider } from './providers';
import { noContent, type ApiRequest } from './request';
import { parseAuthResult, type AuthResult } from './session';
import { publicUser, type PublicUser } from './user';

/** A linked account's photo, chosen or not. */
export interface AvatarPhoto {
	readonly provider: Provider;
	/** Its avatar key. */
	readonly key: string;
}

export interface LinkedAccount {
	readonly provider: Provider;
}

/** What the account screen shows. */
export interface Me {
	readonly user: PublicUser;
	readonly avatar: {
		/**
		 * The current choice as the picker shows it: a preset, `'initial'`, `'photo:<provider>'` or
		 * `'character'`. A string, since a newer server may offer a choice this app doesn't know.
		 */
		readonly choice: string;
		readonly photos: readonly AvatarPhoto[];
	};
	/** Only the providers, never their ids or names: Discord first, Google last. */
	readonly accounts: readonly LinkedAccount[];
	/**
	 * The player's coins and what their character may wear, where the server sells it: without
	 * it, every item is free.
	 */
	readonly cosmetics?: Shop;
}

const provider = oneOf(PROVIDERS);

export const parseMe: Parse<Me> = parser(
	object((me) => ({
		user: me.required('user', publicUser),
		avatar: me.required(
			'avatar',
			object((avatar) => ({
				choice: avatar.required('choice', string),
				photos: avatar.required(
					'photos',
					arrayOf(
						object((photo) => ({
							provider: photo.required('provider', provider),
							key: photo.required('key', string),
						})),
					),
				),
			})),
		),
		accounts: me.required(
			'accounts',
			arrayOf(object((account) => ({ provider: account.required('provider', provider) }))),
		),
		...me.optional('cosmetics', shop),
	})),
);

/** `session_revoked`: the account no longer exists. Forget the session. */
export const ME_ERROR_CODES = ['session_revoked'] as const;

export type MeErrorCode = (typeof ME_ERROR_CODES)[number];

export function getMe(): ApiRequest<Me, MeErrorCode> {
	return {
		method: 'GET',
		path: '/api/me',
		session: 'required',
		parse: parseMe,
		errors: ME_ERROR_CODES,
	};
}

/** The fields a profile change may send. */
interface ProfileFields {
	/** Marks the nickname as chosen, so a provider's sign-in no longer replaces it. */
	readonly nickname?: string;
	readonly avatar?: AvatarChoice;
	/**
	 * The 3D character, as `characterKey` builds it, or null to have none. It may go with the avatar
	 * `'character'`, which is then checked against it. Clearing it while the portrait is the
	 * character sets the portrait back to the default, unless the avatar goes with it.
	 */
	readonly character?: CharacterKey | null;
}

/** At least one of the three. */
export type ProfileChange =
	| (ProfileFields & { readonly nickname: string })
	| (ProfileFields & { readonly avatar: AvatarChoice })
	| (ProfileFields & { readonly character: CharacterKey | null });

/**
 * - `bad_nickname` and `blocked_word`: as a guest's sign-in answers them.
 * - `bad_avatar`: not a valid choice for this account, such as `'character'` without one.
 * - `bad_character`: not a character's key.
 * - `locked_cosmetic`: the character wears an item the player can't wear yet: bought with coins,
 *   or a rank's.
 * - `nothing_to_change`: no field was sent.
 * - `session_revoked`: the account no longer exists.
 * - `too_many_changes`: too many account changes for now.
 */
export const PROFILE_ERROR_CODES = [
	'bad_nickname',
	'blocked_word',
	'bad_avatar',
	'bad_character',
	'locked_cosmetic',
	'nothing_to_change',
	'session_revoked',
	'too_many_changes',
] as const;

export type ProfileErrorCode = (typeof PROFILE_ERROR_CODES)[number];

/**
 * Changes the profile's nickname, avatar or 3D character, for the rooms joined from now on. The
 * answer's new session must be stored, and the room the player is in told what changed.
 */
export function changeProfile(change: ProfileChange): ApiRequest<AuthResult, ProfileErrorCode> {
	return {
		method: 'POST',
		path: '/api/account/profile',
		session: 'required',
		body: change,
		parse: parseAuthResult,
		errors: PROFILE_ERROR_CODES,
	};
}

export interface Unlink {
	readonly provider: Provider;
}

/**
 * - `bad_provider`: the provider isn't a string.
 * - `session_revoked`: the account no longer exists.
 * - `not_linked`: the account has no such provider.
 * - `last_account`: it's the only linked account.
 * - `too_many_changes`: too many account changes for now.
 */
export const UNLINK_ERROR_CODES = [
	'bad_provider',
	'session_revoked',
	'not_linked',
	'last_account',
	'too_many_changes',
] as const;

export type UnlinkErrorCode = (typeof UNLINK_ERROR_CODES)[number];

/**
 * Removes a linked provider while another one stays, and its photo with it. That provider account
 * then signs in as a new account: unlinking Discord means the Activity creates a new one, so warn
 * the player. The answer's new session must be stored.
 */
export function unlinkAccount(provider: Provider): ApiRequest<AuthResult, UnlinkErrorCode> {
	const body: Unlink = { provider };
	return {
		method: 'POST',
		path: '/api/account/unlink',
		session: 'required',
		body,
		parse: parseAuthResult,
		errors: UNLINK_ERROR_CODES,
	};
}

/** `too_many_changes`: too many account changes for now. */
export const LOGOUT_EVERYWHERE_ERROR_CODES = ['too_many_changes'] as const;

export type LogoutEverywhereErrorCode = (typeof LOGOUT_EVERYWHERE_ERROR_CODES)[number];

/**
 * No session issued before now can be renewed, so other devices are out once their `exp` passes.
 * This device deletes its own session right away.
 */
export function logOutEverywhere(): ApiRequest<void, LogoutEverywhereErrorCode> {
	return {
		method: 'POST',
		path: '/api/account/logout-all',
		session: 'required',
		parse: noContent,
		errors: LOGOUT_EVERYWHERE_ERROR_CODES,
	};
}

/**
 * Deletes the profile and everything that hangs from it, guests' too. It can't be undone: ask
 * first. Then the device deletes its session.
 */
export function deleteAccount(): ApiRequest<void, never> {
	return {
		method: 'POST',
		path: '/api/account/delete',
		session: 'required',
		parse: noContent,
		errors: [],
	};
}
