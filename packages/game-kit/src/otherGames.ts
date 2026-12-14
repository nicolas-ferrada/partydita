// The other games this app has, as a game that names them gets them from the app, since a game
// imports no other: any game's name by its id, and the games a Zapping match can play a round of,
// each with its line on the wheel, in the language on screen, and its card's picture, without
// loading any of them.
import type { GameId } from '@partydita/protocol';
import type { GameCard } from './card';

/** A game a Zapping match can play a round of. */
export interface RoundGame {
	/** The id the room names it by. */
	readonly id: GameId;
	/** Its name in the language on screen, as a sentence says it. */
	name(): string;
	/** Its line on the wheel, in the language on screen. */
	line(): string;
	/** Its card's picture: its scene, on its color, as its tile at the table's choice draws it. */
	readonly card: Pick<GameCard, 'color' | 'scene'>;
}

/**
 * The other games, by name. Each text is read in the language on screen on every call, so that in
 * a component it follows a switch of language at once.
 */
export interface OtherGames {
	/**
	 * The name of the game the room names by `id`, this one included, as a sentence says it, or null
	 * for a game this app doesn't have, as a newer server's, which the game words its own way.
	 */
	name(id: string): string | null;
	/**
	 * The games a Zapping match can play a round of, in the order the lobby lists the games, which
	 * is the wheel's.
	 */
	readonly rounds: readonly RoundGame[];
}
