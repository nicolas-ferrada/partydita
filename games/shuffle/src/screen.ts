// What the Zapping's screen draws, read from the room's snapshot alone: the phase, a round's as the
// round in progress, and the match's public view, the same for everyone, who's who, and whether the
// player watches, as the room says or as the match's players leave them out, until the next spin
// seats them, or, for someone in the audience, until its seat played a round, which the match's
// points then hold. The private view is a round's game's, and its own screen reads it.
import {
	orNull,
	rankedOf,
	screenRoomOf,
	watchingOf,
	type GameSnapshot,
	type ScreenRoom,
} from '@partydita/game-kit';
import { readShuffleGame, type ShuffleGame } from '@partydita/protocol';

/** A snapshot, replaced whole by the next one. */
export interface Screen extends ScreenRoom {
	/**
	 * The phase and its public view, or null while there's nothing to draw: a phase this app doesn't
	 * know, as a newer server's, or a view off the API's shape. The next one it can read draws again.
	 */
	readonly game: ShuffleGame | null;
	/**
	 * The player isn't in the match: not one of its players, until the next spin seats them, nor,
	 * in the audience, its seat before it played a round.
	 */
	readonly watching: boolean;
}

export function screenOf(snapshot: GameSnapshot): Screen {
	const game = orNull(() => readShuffleGame(snapshot));
	return {
		...screenRoomOf(snapshot),
		game,
		// The audience's seat is never one of the match's players: it's in once it has match points.
		watching: watchingOf(snapshot, game?.view && rankedOf(game.view, { audience: 'scores' })),
	};
}
