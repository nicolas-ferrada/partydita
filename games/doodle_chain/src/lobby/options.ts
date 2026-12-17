// Garabato en cadena's options as the room's lobby holds them, a change to them as an action, and
// how many of the room's members here are persons, which its start needs, bots never counting.
import type { LobbySnapshot } from '@partydita/game-kit';
import {
	readDoodleChainOptions,
	selectDoodleChain,
	type Action,
	type DoodleChainOptions,
	type GameId,
	type SelectGameErrorCode,
} from '@partydita/protocol';

/** The id the room names the game by. */
export const DOODLE_CHAIN: GameId = 'doodle_chain';

/**
 * The game's options as the room holds them: none while it holds another game, or none at all, and
 * none when they're off the API's shape.
 */
export function doodleOptionsOf(lobby: LobbySnapshot): DoodleChainOptions | undefined {
	const { selected } = lobby;
	if (selected?.id !== DOODLE_CHAIN) return undefined;
	try {
		return readDoodleChainOptions(selected.options);
	} catch {
		return undefined;
	}
}

/** Picks the game with `change` over the options the room holds. Null for a value it won't take. */
export function changeDoodle(
	lobby: LobbySnapshot,
	change: Partial<DoodleChainOptions>,
): Action<SelectGameErrorCode> | null {
	return selectDoodleChain({ ...doodleOptionsOf(lobby), ...change });
}

/** How many of the room's members here are persons: not bots, not away, not watching. */
export function personsIn(lobby: LobbySnapshot): number {
	return lobby.members.filter((member) => !member.bot && !member.away && !member.watching).length;
}
