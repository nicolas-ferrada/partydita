// What Dilemma's screen draws, read from the room's snapshot alone: the phase and its public view,
// the same for everyone, who's who, whether the player watches, as the room, the view or their own
// view says, and the pick the server holds as theirs, from their own view of the dilemma on screen,
// which a stream page never reads.
import {
	orNull,
	privateViewOf,
	screenRoomOf,
	watchingOf,
	type GameSnapshot,
	type ScreenRoom,
} from '@partydita/game-kit';
import {
	readDilemmaGame,
	readDilemmaPrivate,
	type DilemmaGame,
	type DilemmaSide,
} from '@partydita/protocol';

/** A snapshot, replaced whole by the next one. */
export interface Screen extends ScreenRoom {
	/**
	 * The phase and its public view, or null while there's nothing to draw: a phase this app doesn't
	 * know, as a newer server's, or a view off the API's shape. The next one it can read draws again.
	 */
	readonly game: DilemmaGame | null;
	/** The player has no seat this dilemma: they watch until the next one lets them in. */
	readonly watching: boolean;
	/**
	 * The side the server holds as the player's pick of the dilemma on screen, or null: none yet, or
	 * their own view is still the last dilemma's, as it may be for a moment.
	 */
	readonly pick: DilemmaSide | null;
}

export function screenOf(snapshot: GameSnapshot): Screen {
	const game = orNull(() => readDilemmaGame(snapshot));
	const own = orNull(() => readDilemmaPrivate(privateViewOf(snapshot)));
	return {
		...screenRoomOf(snapshot),
		game,
		watching: watchingOf(snapshot, game?.view.players) || own?.role === 'spectator',
		pick: own?.role === 'player' && own.index === game?.view.index ? own.choice : null,
	};
}
