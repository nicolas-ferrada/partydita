// How the game's end reads, from its podium's view: it ended for too few people; with 3 or more, who
// won as the room names them, or nobody; with 2, the pair's score, against its record of the night,
// which it beat or not, as the room says. Each one's score says how far they got: the microgame they
// reached, in its thousands, the points of those who fell under them, which only order those who fell
// in the same microgame.
import type { CambioPhaseViews } from '@partydita/protocol';

/** The scores' unit: how far a player got is its thousands, their points under it. */
const REACHED_UNIT = 1000;

/** The number of the microgame a player reached, from their score, as the podium says it. */
export const reachedOf = (score: number): number => Math.floor(score / REACHED_UNIT);

export type Ending =
	| { readonly kind: 'early' }
	| { readonly kind: 'winners'; readonly winners: readonly string[] }
	| { readonly kind: 'nobody' }
	| {
			readonly kind: 'pair';
			/** The pair's score: the microgames both passed, and both players' points. */
			readonly score: number;
			/** The pair's best score tonight before this game, or 0. */
			readonly record: number;
			readonly newRecord: boolean;
	  };

export function endingOf(view: CambioPhaseViews['game_over']): Ending {
	if (view.endReason === 'not_enough_players') return { kind: 'early' };
	if (view.mode === 'duo') {
		return {
			kind: 'pair',
			score: view.pairScore,
			record: view.record,
			newRecord: view.newRecord,
		};
	}
	return view.winners.length === 0
		? { kind: 'nobody' }
		: { kind: 'winners', winners: view.winners };
}
