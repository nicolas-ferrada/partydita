// What Dilemma's screen draws, read from the room's snapshot alone: the phase and its public view,
// the same for everyone, who's who, and whether the player watches, as the room, the view or their
// own view says.
import {
	orNull,
	screenRoomOf,
	watchingOf,
	type GameSnapshot,
	type ScreenRoom,
} from '@partydita/game-kit';
import { readDilemmaGame, readDilemmaPrivate, type DilemmaGame } from '@partydita/protocol';

/** A snapshot, replaced whole by the next one. */
export interface Screen extends ScreenRoom {
	/**
	 * The phase and its public view, or null while there's nothing to draw: a phase this app doesn't
	 * know, as a newer server's, or a view off the API's shape. The next one it can read draws again.
	 */
	readonly game: DilemmaGame | null;
	/** The player has no seat this dilemma: they watch until the next one lets them in. */
	readonly watching: boolean;
}

export function screenOf(snapshot: GameSnapshot): Screen {
	const game = orNull(() => readDilemmaGame(snapshot));
	const own = orNull(() => readDilemmaPrivate(snapshot.private));
	return {
		...screenRoomOf(snapshot),
		game,
		watching: watchingOf(snapshot, game?.view.players) || own?.role === 'spectator',
	};
}
