// What the player got from something they finished, as the server sends it: after a group game, on
// their own sockets (`progress`), and in the Daily Trivia's result. One reader for both.
import { arrayOf, number, object, oneOf, string, type Reader } from './parse';

/** What a finished game, or a finished Daily Trivia, gave the player. */
export interface Progress {
	/** The game's id: `daily` for the Daily Trivia. */
	readonly game: string;
	/** The XP it gave, achievements and any Daily Trivia bonus included. */
	readonly xp: number;
	readonly levelFrom: number;
	readonly level: number;
	/** The XP into the current level. */
	readonly into: number;
	/** The XP the current level needs. */
	readonly needed: number;
	/** The achievements it unlocked, by id. One this app doesn't know is a newer one. */
	readonly unlocked: readonly string[];
	/** The coins it gave, its unlocked achievements' included, where the server counts them. */
	readonly coins?: number;
	/** It made the player a founder. */
	readonly founder?: true;
	/** The part of `xp` that came from the Daily Trivia's bonus, after a group game. */
	readonly daily?: number;
}

export const readProgress: Reader<Progress> = object((progress) => ({
	game: progress.required('game', string),
	xp: progress.required('xp', number),
	levelFrom: progress.required('levelFrom', number),
	level: progress.required('level', number),
	into: progress.required('into', number),
	needed: progress.required('needed', number),
	unlocked: progress.required('unlocked', arrayOf(string)),
	...progress.optional('coins', number),
	...progress.optional('founder', oneOf([true])),
	...progress.optional('daily', number),
}));
