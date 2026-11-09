// How the match's podium ranks it, as the production client orders it: the match's players, then the
// audience's seat once it scored, by the server's match points, equal ones by more rounds won, the
// tiebreak the server settles a win by, and then in the room's order. Equal totals still share their
// place, unless the server named one of them the winner. It only orders what the server counted.
import { rankedOf, type Ranking } from '@partydita/game-kit';
import type { ShuffleView } from '@partydita/protocol';

/** The rounds `id` won, as the view counts them: never Object's own keys, for an id such as `constructor`. */
export function roundsWonOf(view: Pick<ShuffleView, 'wins'>, id: string): number {
	return Object.prototype.hasOwnProperty.call(view.wins, id) ? (view.wins[id] ?? 0) : 0;
}

/** Who's ranked, and the order equal totals go in: more rounds won first, then the room's order. */
export function rankingOf(view: Pick<ShuffleView, 'players' | 'scores' | 'wins'>): Ranking {
	const ranking = { audience: 'scores' } as const;
	return {
		...ranking,
		order: [...rankedOf(view, ranking)].sort((a, b) => roundsWonOf(view, b) - roundsWonOf(view, a)),
	};
}
