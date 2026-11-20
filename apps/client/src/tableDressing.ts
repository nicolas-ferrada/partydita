// What the plaza's table wears for the room: the dressing of the game running there, or with none,
// of the game its host picked, from the games' registry; with neither, as at the choice, nothing,
// and the table stands plain.
import type { DressingId } from '@partydita/plaza';
import type { RoomView } from '@partydita/protocol';
import { gameEntry, type GameRegistry } from './gameHost/registry';

/**
 * The dressing for `view`, the room's view or none outside a room: null for the plain table, as for
 * a game that wears none or one this app doesn't have.
 */
export function dressingOf(
	view: Pick<RoomView, 'game' | 'selectedGame'> | undefined,
	games: GameRegistry,
): DressingId | null {
	const game = view?.game ?? view?.selectedGame;
	if (!game) return null;
	return gameEntry(games, game.id)?.dressing ?? null;
}
