// How the game's end reads, from its podium's view: it ended for too few people; with 3 or more, who
// won as the room names them, or nobody; with 2, how far the pair got together, against its record of
// the night, which it beat or not, as the room says.
import type { CambioPhaseViews } from '@partydita/protocol';

export type Ending =
	| { readonly kind: 'early' }
	| { readonly kind: 'winners'; readonly winners: readonly string[] }
	| { readonly kind: 'nobody' }
	| {
			readonly kind: 'pair';
			/** The microgames both passed: the pair's score. */
			readonly together: number;
			/** The pair's best tonight before this game, or 0. */
			readonly record: number;
			readonly newRecord: boolean;
	  };

export function endingOf(view: CambioPhaseViews['game_over']): Ending {
	if (view.endReason === 'not_enough_players') return { kind: 'early' };
	if (view.mode === 'duo') {
		return {
			kind: 'pair',
			together: view.together,
			record: view.record,
			newRecord: view.newRecord,
		};
	}
	return view.winners.length === 0
		? { kind: 'nobody' }
		: { kind: 'winners', winners: view.winners };
}
