// What Tutti Frutti's header says over each phase, as the production client's: the phase's title,
// the round once the first one starts, and in a draw between rounds the one it draws for, unless
// the game plays as a round of a match, the round's letter from the writing on, never in a draw,
// and the timer. The writing counts down to when its time runs out,
// which the view says, rather than to the phase's deadline, which comes a moment later; as someone
// calls STOP!, no timer shows.
import { TICK_UNDER_SECONDS } from '@partydita/game-kit';
import type { TuttiFruttiGame, TuttiFruttiPhase } from '@partydita/protocol';

/** Under how many seconds left the writing's timer turns urgent, sooner than other phases'. */
export const WRITING_URGENT_SECONDS = 10;

export interface HeaderOf {
	/** The phase's title, by its text's key. */
	readonly title: `phase.${TuttiFruttiPhase}`;
	/**
	 * The round and how many the game plays, or null before the first one, and as a round of a match,
	 * whose banner says which round.
	 */
	readonly round: { readonly round: number; readonly total: number } | null;
	/** When the timer reaches 0, on the server's clock, or null for no timer. */
	readonly deadline: number | null;
	/** Under how many seconds left the timer turns urgent: in the writing, sooner than every game's. */
	readonly urgentUnder: number;
	/** The round's letter, in its box before the title, or null for none. */
	readonly letter: string | null;
}

/**
 * The header over `game`, whose phase closes at `deadline` on the server's clock, played on its own
 * or as a round of a match (`asRound`).
 */
export function headerOf(
	game: TuttiFruttiGame,
	deadline: number | null,
	asRound = false,
): HeaderOf {
	const { phase, view } = game;
	// A draw between rounds still holds the round before's number and letter: it draws for the next.
	const drawing = phase === 'category_draw';
	const round = drawing && view.round > 0 ? view.round + 1 : view.round;
	const shown = {
		title: `phase.${phase}`,
		round: round > 0 && !asRound ? { round, total: view.totalRounds } : null,
		letter: drawing || phase === 'game_over' || view.letter === '' ? null : view.letter,
	} as const;
	if (phase === 'writing') {
		return { ...shown, deadline: view.writeEndsAt, urgentUnder: WRITING_URGENT_SECONDS };
	}
	return {
		...shown,
		deadline: phase === 'closing' ? null : deadline,
		urgentUnder: TICK_UNDER_SECONDS,
	};
}

/**
 * What the phase comes in again on: the phase, the round and the category under review. STOP! keeps
 * the writing on, since the same sheet locks rather than come in again.
 */
export function enterOf({ phase, view }: TuttiFruttiGame): string {
	const stage = phase === 'closing' ? 'writing' : phase;
	return `${stage}:${view.round}:${phase === 'review' ? view.reviewIndex : 0}`;
}
