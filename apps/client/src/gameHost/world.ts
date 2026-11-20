// The world a game's lobby shows in at the table: the table's panel takes the game's card color under
// a veil of black, the theme's world shades, as deep as the words need where they go, so that they
// read on every game's color, and lighter where none go, toward the game's picture on a computer.
// Which game's world it is comes from the room's view.
import type { RoomView } from '@partydita/protocol';
import { pickAmong } from './choice';
import type { ListedGame } from './registry';

/**
 * The game whose lobby shows at the table, whose world its panel takes: the place's one game, or the
 * room's pick among its games, while no game runs. Undefined at the choice, and while one runs.
 */
export function worldGame(
	games: readonly ListedGame[],
	view: Pick<RoomView, 'game' | 'selectedGame'>,
): ListedGame | undefined {
	if (view.game !== null) return undefined;
	const only = games.length === 1 ? games[0] : undefined;
	if (only) return only.entry.available ? only : undefined;
	return pickAmong(games, view.selectedGame);
}
