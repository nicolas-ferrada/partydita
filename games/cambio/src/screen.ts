// What ¡Cambio!'s screen draws, read from the room's snapshot alone: the phase and its public view,
// the same for everyone, the player's own verdicts this block, who's who, whether the player
// watches, and whether this device plays the block on screen, and if not, why.
import {
	orNull,
	privateViewOf,
	screenRoomOf,
	watchingOf,
	type GameSnapshot,
	type ScreenRoom,
} from '@partydita/game-kit';
import {
	readCambioGame,
	readCambioPrivate,
	type CambioGame,
	type CambioPrivateView,
} from '@partydita/protocol';
import { playsOf, type Plays } from './plays';

/** A snapshot, replaced whole by the next one. */
export interface Screen extends ScreenRoom {
	/**
	 * The phase and its public view, or null while there's nothing to draw: a phase this app doesn't
	 * know, as a newer server's, or a view off the API's shape. The next one it can read draws again.
	 */
	readonly game: CambioGame | null;
	/** The room's verdicts on the player's own results this block, or null. */
	readonly own: CambioPrivateView;
	/** The player has no seat in the game: they came in after it started, or they're the audience. */
	readonly watching: boolean;
	/** How this device takes the block on screen, or null on the podium or with nothing to draw. */
	readonly plays: Plays | null;
}

export function screenOf(snapshot: GameSnapshot): Screen {
	const room = screenRoomOf(snapshot);
	const game = orNull(() => readCambioGame(snapshot));
	const watching = watchingOf(snapshot, game?.view.players) || room.inAudience;
	return {
		...room,
		game,
		own: orNull(() => readCambioPrivate(privateViewOf(snapshot))),
		watching,
		plays:
			game === null || game.phase === 'game_over' ? null : playsOf(game.view, room.you, watching),
	};
}

/** What the phase comes in again on: the stage stays through the blocks, and the podium comes in. */
export function enterOf(game: CambioGame | null): string {
	return game?.phase === 'game_over' ? 'over' : 'play';
}
