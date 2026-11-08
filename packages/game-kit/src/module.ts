// The GameModule contract: what a game declares, and what it gives back once mounted. The app
// loads a game's module, its lobby and its screen, only where the game is launched from or as a
// game it plays starts, as a chunk of its own.
import type { GameId } from '@partydita/protocol';
import type { GameContext } from './context';
import type { LobbyContext, MountedLobby } from './lobby';
import type { GameLocales, GameTexts } from './texts';

/** A game mounted in the app. */
export interface MountedGame {
	/**
	 * Takes the game away, once its exit transition has played: settles when it's gone, and the
	 * app removes what it drew in only then.
	 */
	unmount(): Promise<void>;
}

/**
 * A game, as its folder's module exports it by default. It draws only from what its context
 * gives it: the server decides every rule, timer, score and outcome.
 */
export interface GameModule<English extends GameTexts = GameTexts> {
	/** The id the room names the game by. */
	readonly id: GameId;
	/** Its own texts, in every language the app ships. */
	readonly texts: GameLocales<English>;
	/**
	 * Draws the game's lobby in `target`: what shows wherever the game is launched from before it
	 * starts, such as its options, how they're picked, who plays and the start, until it's
	 * unmounted. Every choice in it is one of the room's actions, which the room decides on.
	 */
	mountLobby(target: HTMLElement, context: LobbyContext<English>): MountedLobby;
	/**
	 * Draws the game in `target`, which the app keeps under the strip, or filling the screen
	 * without one, until the game is unmounted. It's mounted once per game played, and stays
	 * mounted through the room's changes and its reconnections.
	 */
	mount(target: HTMLElement, context: GameContext<English>): MountedGame;
}
