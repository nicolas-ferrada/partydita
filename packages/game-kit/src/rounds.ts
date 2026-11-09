// A game that plays rounds of the others, as the Zapping plays each round of its match with another
// game's own screen under its banner: the way the app gives it to play one, the context it gets it
// in and its module. A game imports no other, so the app, which knows the games, draws the round's
// game where the game says, and the game knows nothing of it but the id the room names it by.
import type { GameContext, GameSnapshot, Readable } from './context';
import type { GameModule, MountedGame } from './module';
import type { OtherGames } from './otherGames';
import type { GameTexts } from './texts';

/** The way the app gives a game to play a round of another, inside its own screen. */
export interface RoundPlayer {
	/**
	 * Fetches the game the room names by `id` ahead, as the wheel lands on it, so that its round
	 * shows sooner. Nothing for a game this app doesn't have.
	 */
	preload(id: string): void;
	/**
	 * Plays a round of the game the room names by `id` in `place`, an element of the game's own,
	 * until it's unmounted: the game's own screen, given `room`, the round as that game draws it,
	 * which says it's a round (`asRound`) and never that it started (`started`), since the match said
	 * its line, and everything else a game gets, for the round alone; its layers take Back before the
	 * game's. While its module loads, or where it failed to, the app says so there, and for a game
	 * this app doesn't have, its card: the room goes on. One round is one mount: a new round, or one
	 * that replaced a skipped one, is played anew. The round goes as it's unmounted, once its exit
	 * has played, letting go of everything it asked for.
	 */
	play(id: string, place: HTMLElement, room: Readable<GameSnapshot>): MountedGame;
	/**
	 * Whether a layer of a round's own, as its rules or a question, covers the round's place, now and
	 * on every change: the game keeps the rest of its screen, as its banner, out of reach meanwhile.
	 * A round's field with the focus covers nothing, though it takes Back first (`BackClaim`).
	 */
	readonly covered: Readable<boolean>;
}

/**
 * What a game that plays rounds of the others gets from the app while it runs: a game's context,
 * the other games by name, which it always gets, and the way to play a round of one. No other game
 * gets it.
 */
export interface RoundsContext<English extends GameTexts = GameTexts> extends GameContext<English> {
	readonly games: OtherGames;
	readonly rounds: RoundPlayer;
}

/**
 * A game that plays rounds of the others, as its folder's module exports it by default: a game's
 * module, mounted with the way to play a round.
 */
export interface RoundsModule<English extends GameTexts = GameTexts> extends Omit<
	GameModule<English>,
	'mount'
> {
	/**
	 * Draws the game in `target`, as a game's `mount` does, given the way to play a round of another
	 * game in an element of its own.
	 */
	mount(target: HTMLElement, context: RoundsContext<English>): MountedGame;
}
