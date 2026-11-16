// Profiles over HTTP: the player's own, and the public card of anyone who has one. Game and
// achievement ids stay plain strings, since a newer server may count ones this app doesn't know.
import { AUDIENCE_SEAT } from './games';
import {
	arrayOf,
	nullable,
	number,
	object,
	oneOf,
	parser,
	string,
	type Parse,
	type Reader,
} from './parse';
import type { ApiRequest } from './request';
import { publicUser, type PublicUser } from './user';

/** Where a player's level stands, as the server works it out: never from the XP here. */
export interface ProfileLevel {
	/** The total XP toward the level. */
	readonly xp: number;
	readonly level: number;
	/** The XP into this level, of `needed`. */
	readonly into: number;
	/** The XP this level needs to reach the next. */
	readonly needed: number;
}

/** A player's totals in one game. */
export interface GameTotals {
	/** The game's id. */
	readonly game: string;
	readonly played: number;
	readonly won: number;
	/** The highest score in one game. */
	readonly best: number;
}

/** One achievement on the player's own profile, done or not. */
export interface Achievement {
	/** Its id (`readAchievementId`). */
	readonly id: string;
	readonly done: boolean;
	/** Capped at `goal`. */
	readonly progress: number;
	readonly goal: number;
}

/** One of the player's last games. */
export interface RecentGame {
	/** The game's id. */
	readonly game: string;
	/** When it ended. */
	readonly endedAt: number;
	/** 1 for the first, ties sharing it, or null where they scored nothing. */
	readonly place: number | null;
	readonly won: boolean;
	/** How many played it. */
	readonly players: number;
}

/** Someone the player plays with often, as they are now. */
export interface PlayedWithPlayer {
	readonly id: string;
	/** Their current nickname. */
	readonly name: string;
	/** Their current avatar key, or null for the initial. */
	readonly avatar: string | null;
	/** How many of the player's recent games they played together. */
	readonly games: number;
}

/** What the player's own profile shows, only to them. */
export interface MyProfile {
	readonly user: PublicUser;
	readonly level: ProfileLevel;
	readonly founder: boolean;
	/** The server still makes founders (`FOUNDERS_LEVEL`). */
	readonly foundersOpen: boolean;
	/** The coins the player has, earned by playing, where the server counts them. */
	readonly coins?: number;
	/** Games played, every game's, a retired one's included. */
	readonly played: number;
	readonly won: number;
	/** The most played game's id, or null when there's none. */
	readonly favorite: string | null;
	/** By game, most played first. */
	readonly games: readonly GameTotals[];
	/** Every achievement, done or not, in the server's order. */
	readonly achievements: readonly Achievement[];
	/** The last games, newest first. */
	readonly recent: readonly RecentGame[];
	/** Who appears most in the player's recent games, as the server lists them. */
	readonly playedWith: readonly PlayedWithPlayer[];
}

/** What anyone in a room may see of a player: never their history or who they play with. */
export interface ProfileCard {
	/** Their profile's own nickname, which may differ from the one the room shows. */
	readonly user: PublicUser;
	readonly level: number;
	readonly founder: boolean;
	/** Games played, every game's, a retired one's included. */
	readonly played: number;
	readonly won: number;
	/** The most played game's id, or null when there's none. */
	readonly favorite: string | null;
	readonly games: readonly GameTotals[];
	/** The ids of the achievements they have. */
	readonly achievements: readonly string[];
}

const flag = oneOf([true, false]);

const gameTotals: Reader<GameTotals> = object((totals) => ({
	game: totals.required('game', string),
	played: totals.required('played', number),
	won: totals.required('won', number),
	best: totals.required('best', number),
}));

export const parseMyProfile: Parse<MyProfile> = parser(
	object((profile) => ({
		user: profile.required('user', publicUser),
		level: profile.required(
			'level',
			object((level) => ({
				xp: level.required('xp', number),
				level: level.required('level', number),
				into: level.required('into', number),
				needed: level.required('needed', number),
			})),
		),
		founder: profile.required('founder', flag),
		foundersOpen: profile.required('foundersOpen', flag),
		...profile.optional('coins', number),
		played: profile.required('played', number),
		won: profile.required('won', number),
		favorite: profile.required('favorite', nullable(string)),
		games: profile.required('games', arrayOf(gameTotals)),
		achievements: profile.required(
			'achievements',
			arrayOf(
				object((achievement) => ({
					id: achievement.required('id', string),
					done: achievement.required('done', flag),
					progress: achievement.required('progress', number),
					goal: achievement.required('goal', number),
				})),
			),
		),
		recent: profile.required(
			'recent',
			arrayOf(
				object((game) => ({
					game: game.required('game', string),
					endedAt: game.required('endedAt', number),
					place: game.required('place', nullable(number)),
					won: game.required('won', flag),
					players: game.required('players', number),
				})),
			),
		),
		playedWith: profile.required(
			'playedWith',
			arrayOf(
				object((player) => ({
					id: player.required('id', string),
					name: player.required('name', string),
					avatar: player.required('avatar', nullable(string)),
					games: player.required('games', number),
				})),
			),
		),
	})),
);

/** `session_revoked`: the account no longer exists. Forget the session. */
export const MY_PROFILE_ERROR_CODES = ['session_revoked'] as const;

export type MyProfileErrorCode = (typeof MY_PROFILE_ERROR_CODES)[number];

/** The player's own profile. */
export function getMyProfile(): ApiRequest<MyProfile, MyProfileErrorCode> {
	return {
		method: 'GET',
		path: '/api/profile',
		session: 'required',
		parse: parseMyProfile,
		errors: MY_PROFILE_ERROR_CODES,
	};
}

export const parseProfileCard: Parse<ProfileCard> = parser(
	object((card) => ({
		user: card.required('user', publicUser),
		level: card.required('level', number),
		founder: card.required('founder', flag),
		played: card.required('played', number),
		won: card.required('won', number),
		favorite: card.required('favorite', nullable(string)),
		games: card.required('games', arrayOf(gameTotals)),
		achievements: card.required('achievements', arrayOf(string)),
	})),
);

declare const CARD: unique symbol;

/** The id of someone who has a card, as `hasCard` tells: the only id a card's call takes. */
export type CardHolderId = string & { readonly [CARD]: true };

// The ids the API gives the room's bots, `@bot:1` and on.
const BOT_ID_PREFIX = '@bot:';

/**
 * Whether a room's member, by their id, has a card: a player does, while a bot and the audience's
 * seat have no profile.
 */
export function hasCard(id: string): id is CardHolderId {
	return id !== AUDIENCE_SEAT && !id.startsWith(BOT_ID_PREFIX);
}

/** `no_profile`: no such player. */
export const PROFILE_CARD_ERROR_CODES = ['no_profile'] as const;

export type ProfileCardErrorCode = (typeof PROFILE_CARD_ERROR_CODES)[number];

/** A player's card, for an id `hasCard` took. */
export function getProfileCard(id: CardHolderId): ApiRequest<ProfileCard, ProfileCardErrorCode> {
	return {
		method: 'GET',
		path: `/api/profile/${encodeURIComponent(id)}/card`,
		session: 'required',
		parse: parseProfileCard,
		errors: PROFILE_CARD_ERROR_CODES,
	};
}
