// The last game's result, as the room's panel tells it back in the lobby, from the room's view: which
// game, by its name in the player's language, and who had the most points, as the server counted
// them, those who left included, by the names the room kept for them. The view names no winners, and
// a game may break a tie or leave out one who left, so the panel says who had the most points rather
// than deciding who won.
import type { MessageKey, RoomSnapshot } from '@partydita/core';
import type { GameName } from '@partydita/game-kit';
import { standingsOf } from '@partydita/game-kit/standings';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { gameNameOf, type GameRegistry } from './gameHost/registry';

/** Someone in the result: by their name, or, with none, by a text that says who. */
export type Who =
	| { readonly name: string; readonly you: boolean }
	| { readonly text: Extract<MessageKey, 'scoreboard.audience' | 'scoreboard.gone'> };

/** What the result says besides the game. */
export type Outcome =
	/** Who had the most points, tied ones in the room's order, and how many. */
	| { readonly kind: 'top'; readonly who: readonly Who[]; readonly points: number }
	/** The host ended the game, and no points were kept. */
	| { readonly kind: 'ended' }
	/** Nobody scored. */
	| { readonly kind: 'none' };

export interface LastResultLine {
	/** Its name, or null for a game this app doesn't have. */
	readonly game: GameName | null;
	readonly outcome: Outcome;
}

/** The last game's result, back in the lobby, or none: while a game runs, or before any ended. */
export function lastResultOf(
	room: RoomSnapshot | undefined,
	games: GameRegistry,
): LastResultLine | undefined {
	const last = room?.view.lastResult;
	if (!room || !last || room.view.game) return undefined;
	const { players } = room.view;
	const standings = standingsOf(
		last.scores,
		players.map(({ id }) => id),
	);
	const game = gameNameOf(games, last.gameId);
	const [first] = standings;
	// The room's view keeps no points when the host ended the game.
	if (!first) return { game, outcome: { kind: 'ended' } };
	if (first.total <= 0) return { game, outcome: { kind: 'none' } };
	const whoIs = (id: string): Who => {
		const name = players.find((player) => player.id === id)?.name ?? ownName(last.names, id);
		if (name !== undefined) return { name, you: id === room.you };
		return { text: id === AUDIENCE_SEAT ? 'scoreboard.audience' : 'scoreboard.gone' };
	};
	const who = standings.filter(({ place }) => place === 1).map(({ id }) => whoIs(id));
	return { game, outcome: { kind: 'top', who, points: first.total } };
}

/** A name the room kept for one who left, by their id: only its own keys. */
function ownName(names: Readonly<Record<string, string>> | undefined, id: string) {
	return names && Object.prototype.hasOwnProperty.call(names, id) ? names[id] : undefined;
}
