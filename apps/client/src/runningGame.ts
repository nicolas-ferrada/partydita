// The game running in the room, as the screens tell it: its name, which each game ships, from the id
// the room gives it, whether the player only watches it until the game lets them in, and whether the
// room then seats them at its next round. The room's view says who plays: that's the game's to
// decide, never the client's; and the registry says which game plays rounds of the others.
import type { RoomSnapshot } from '@partydita/core';
import type { GameName } from '@partydita/game-kit';
import { GAME_OVER_PHASE } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { gameEntry, type GameRegistry } from './gameHost/registry';

export interface RunningGame {
	/** Its name, or null for a game this app doesn't have. */
	readonly name: GameName | null;
	/** The player is a spectator, who joins when the game lets them in. */
	readonly watching: boolean;
	/**
	 * The player watches a game that plays rounds of the others, as the Zapping, before its podium:
	 * the room seats one who watches at its next round. Any other game seats them when it says, as at
	 * its next question or at the next game, which its own screen tells them.
	 */
	readonly nextRound: boolean;
}

/** The game running in `room`, if any: none in the lobby, or in no room. */
export function runningGame(
	room: RoomSnapshot | undefined,
	games: GameRegistry,
): RunningGame | undefined {
	const game = room?.view.game;
	if (room === undefined || !game) return undefined;
	const entry = gameEntry(games, game.id);
	const you = room.view.players.find((player) => player.id === room.you);
	const watching = you?.role === 'spectator';
	return {
		name: entry?.name ?? null,
		watching,
		nextRound: watching && entry?.playsRounds === true && game.phase !== GAME_OVER_PHASE,
	};
}

/**
 * A game's name in the language on screen, as a sentence says it. One this app doesn't have, as a
 * newer server's, is "a game".
 */
export function sayGame(i18n: Pick<I18n, 'locale' | 't'>, name: GameName | null): string {
	return name === null ? i18n.t('game.unknown') : name[i18n.locale];
}
