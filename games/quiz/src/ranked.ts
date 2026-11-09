// How Trivia's game end ranks its players, as the production client orders them: by the server's
// totals, equal ones by more right answers, the first tiebreak the server settles a win by, and then
// in the room's order. Equal totals still share their place, unless the server named one of them
// the winner. It only orders what the server counted.
import type { Ranking } from '@partydita/game-kit';
import type { QuizView } from '@partydita/protocol';

/** The order equal totals go in: more right answers first, then the room's order. */
export function rankingOf(view: Pick<QuizView, 'players' | 'right'>): Ranking {
	const right = (id: string): number => view.right[id] ?? 0;
	return { order: [...view.players].sort((a, b) => right(b) - right(a)) };
}
