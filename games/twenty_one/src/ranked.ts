// How 21's game end ranks its players, as the production client orders them: by the server's
// totals, equal ones by more hands won or tied, the first tiebreak the server settles a win by, and
// then in the room's order. Equal totals still share their place, unless the server named one of
// them the winner. It only orders what the server counted.
import type { Ranking } from '@partydita/game-kit';
import type { TwentyOneView } from '@partydita/protocol';

/**
 * The hands `id` won or tied, as the view counts them, a doubled one once: never Object's own keys,
 * for an id such as `constructor`.
 */
export function handsWonOf(view: Pick<TwentyOneView, 'wins'>, id: string): number {
	return Object.prototype.hasOwnProperty.call(view.wins, id) ? (view.wins[id] ?? 0) : 0;
}

/** The order equal totals go in: more hands won first, then the room's order. */
export function rankingOf(view: Pick<TwentyOneView, 'players' | 'wins'>): Ranking {
	return {
		order: [...view.players].sort((a, b) => handsWonOf(view, b) - handsWonOf(view, a)),
	};
}
