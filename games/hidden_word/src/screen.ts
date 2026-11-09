// What Hidden Word's screen draws, read from the room's snapshot alone: the phase and its public
// view, the same for everyone, and who's who. The game has nothing private.
import {
	orNull,
	screenRoomOf,
	watchingOf,
	type GameSnapshot,
	type ScreenRoom,
} from '@partydita/game-kit';
import { readHiddenWordGame, type HiddenWordGame } from '@partydita/protocol';

/** A snapshot, replaced whole by the next one. */
export interface Screen extends ScreenRoom {
	/**
	 * The phase and its public view, or null while there's nothing to draw: a phase this app doesn't
	 * know, as a newer server's, a view of the game's earlier rules, or one off the API's shape.
	 */
	readonly game: HiddenWordGame | null;
	/** The player has no seat this word: they watch until the next one lets them in. */
	readonly watching: boolean;
}

export function screenOf(snapshot: GameSnapshot): Screen {
	const game = orNull(() => readHiddenWordGame(snapshot));
	return {
		...screenRoomOf(snapshot),
		game,
		watching: watchingOf(snapshot, game?.view.players),
	};
}
