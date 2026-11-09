// What the night's awards' screen draws, read from the room's snapshot alone: the phase and its public
// view, the same for everyone in the room, who's who, who sits at the table, and whether the player
// only watches.
import { orNull, screenRoomOf, type GameSnapshot, type ScreenRoom } from '@partydita/game-kit';
import { AUDIENCE_SEAT, readAwardsGame, type AwardsGame } from '@partydita/protocol';

/** A snapshot, replaced whole by the next one. */
export interface Screen extends ScreenRoom {
	/**
	 * The phase and its public view, or null while there's nothing to draw: a phase this app doesn't
	 * know, as a newer server's, or a view off the API's shape. The next one it can read draws again.
	 */
	readonly game: AwardsGame | null;
	/**
	 * The player isn't seated in the ceremony, as the room says, as one who came in after it started:
	 * the room refuses the ceremony's own actions from them, the host's included.
	 */
	readonly watching: boolean;
}

export function screenOf(snapshot: GameSnapshot): Screen {
	return {
		...screenRoomOf(snapshot),
		game: orNull(() => readAwardsGame(snapshot)),
		watching: snapshot.watching,
	};
}

/**
 * Whether one the view names, by id, sits at the ceremony's table, where the strip shows them: seated
 * in it as the room says, never the audience's seat, which no one sits in, nor one who left, whom
 * the view still names.
 */
export function atTableOf({ seats }: Pick<Screen, 'seats'>): (id: string) => boolean {
	return (id) => id !== AUDIENCE_SEAT && seats.has(id);
}

/** What the phase comes in again on: the phase, and the award on screen. */
export function enterOf(game: AwardsGame | null): string {
	return game === null ? '' : `${game.phase}:${game.view.index}`;
}
