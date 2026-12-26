// What the player got from a group game they finished, as the server sends it on their own sockets
// (`progress`).
import { arrayOf, number, object, oneOf, string, type Reader } from './parse';

/** What a finished game gave the player. */
export interface Progress {
	/** The game's id. */
	readonly game: string;
	/** The XP it gave, achievements included. */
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
}));
