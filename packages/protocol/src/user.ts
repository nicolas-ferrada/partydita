// A player as the server shows them to anyone: id, nickname, kind of account, avatar, 3D character
// and level.
import { nullable, number, object, oneOf, string, type Reader } from './parse';

/** A guest has no linked account; a user has at least one. */
export const ACCOUNT_KINDS = ['guest', 'user'] as const;

export type AccountKind = (typeof ACCOUNT_KINDS)[number];

/**
 * The nickname field's limit, in characters. The server cleans a nickname and cuts it to this
 * rather than refusing it, so the field shows the limit.
 */
export const NICKNAME_MAX_LENGTH = 24;

export interface PublicUser {
	/** The player's id, a UUID, stable for the account's whole life. */
	readonly id: string;
	/** The nickname. */
	readonly name: string;
	readonly kind: AccountKind;
	/** The avatar key, or null for the nickname's initial on a color. */
	readonly avatar: string | null;
	/**
	 * Their 3D character's key (`readCharacterKey`), or null when they haven't chosen one. A string,
	 * since a newer server may send names this app doesn't know.
	 */
	readonly character: string | null;
	/** The profile level, from 1. */
	readonly level: number;
}

export const publicUser: Reader<PublicUser> = object((user) => ({
	id: user.required('id', string),
	name: user.required('name', string),
	kind: user.required('kind', oneOf(ACCOUNT_KINDS)),
	avatar: user.required('avatar', nullable(string)),
	character: user.required('character', nullable(string)),
	level: user.required('level', number),
}));
