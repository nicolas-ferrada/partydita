// The game running in the room, as the screens tell it: its name, which each game ships, from the id
// the room gives it, and whether the player only watches it until the game lets them in. The room's
// view says both: who plays is the game's to decide, never the client's.
import type { RoomSnapshot } from '@partydita/core';
import type { GameName } from '@partydita/game-kit';
import type { I18n } from '@partydita/ui';
import { gameNameOf, type GameRegistry } from './gameHost/registry';

export interface RunningGame {
	/** Its name, or null for a game this app doesn't have. */
	readonly name: GameName | null;
	/** The player is a spectator, who joins when the game lets them in. */
	readonly watching: boolean;
}

/** The game running in `room`, if any: none in the lobby, or in no room. */
export function runningGame(
	room: RoomSnapshot | undefined,
	games: GameRegistry,
): RunningGame | undefined {
	const game = room?.view.game;
	if (room === undefined || !game) return undefined;
	const you = room.view.players.find((player) => player.id === room.you);
	return { name: gameNameOf(games, game.id), watching: you?.role === 'spectator' };
}

/**
 * A game's name in the language on screen, as a sentence says it. One this app doesn't have, as a
 * newer server's, is "a game".
 */
export function sayGame(i18n: Pick<I18n, 'locale' | 't'>, name: GameName | null): string {
	return name === null ? i18n.t('game.unknown') : name[i18n.locale];
}
