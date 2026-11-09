// What Rate's header says over each phase, as the production client's: the phase's title, the
// round, unless the game plays as a round of a match, and the timer. The writing counts down to
// when its time runs out, which the view says, rather than to the phase's deadline, which comes a
// moment later, and turns urgent sooner.
import { TICK_UNDER_SECONDS } from '@partydita/game-kit';
import type { RateGame, RatePhase } from '@partydita/protocol';

/** Under how many seconds left the writing's timer turns urgent, sooner than other phases'. */
export const WRITING_URGENT_SECONDS = 10;

export interface HeaderOf {
	/** The phase's title, by its text's key. */
	readonly title: `phase.${RatePhase}`;
	/**
	 * The round and how many the game plays, or null as a round of a match, whose banner says which
	 * round.
	 */
	readonly round: { readonly round: number; readonly total: number } | null;
	/** When the timer reaches 0, on the server's clock, or null for no timer. */
	readonly deadline: number | null;
	/** Under how many seconds left the timer turns urgent: in the writing, sooner than every game's. */
	readonly urgentUnder: number;
}

/**
 * The header over `game`, whose phase closes at `deadline` on the server's clock, played on its own
 * or as a round of a match (`asRound`).
 */
export function headerOf(game: RateGame, deadline: number | null, asRound = false): HeaderOf {
	const { phase, view } = game;
	const shown = {
		title: `phase.${phase}`,
		round: asRound ? null : { round: view.round, total: view.totalRounds },
	} as const;
	return phase === 'writing'
		? { ...shown, deadline: view.writeEndsAt, urgentUnder: WRITING_URGENT_SECONDS }
		: { ...shown, deadline, urgentUnder: TICK_UNDER_SECONDS };
}

/** What the phase comes in again on: the phase, the round and the but on screen. */
export function enterOf({ phase, view }: RateGame): string {
	return `${phase}:${view.round}:${view.index}`;
}
