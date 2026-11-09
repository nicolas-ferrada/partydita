// What Dilemma's header says over each phase, as the production client's: while a dilemma is picked
// and revealed, its number, unless the game plays as a round of a match, and its category, and on
// the game's end its own title. The pick counts down to when it closes, which the view says, rather
// than to the phase's deadline a moment later, urgent in its last seconds; the reveal and the
// game's end count down to their deadlines, never urgent. And what the phase comes in again on, and
// while the duel shows, which takes the screen's height and, side by side, more than the column's
// width.
import { TICK_UNDER_SECONDS } from '@partydita/game-kit';
import type { Dilemma, DilemmaGame } from '@partydita/protocol';
import type { DuelLayout } from './layout';

export interface HeaderOf {
	/**
	 * The dilemma's number, from 1, and how many the game plays, or null on the game's end, and as a
	 * round of a match, whose banner says which round.
	 */
	readonly count: { readonly n: number; readonly total: number } | null;
	/** The dilemma's category, while it's picked and revealed. */
	readonly category: Pick<Dilemma, 'cat' | 'catName'> | null;
	/** When the timer reaches 0, on the server's clock, or null for no timer. */
	readonly deadline: number | null;
	/** Under how many seconds left the timer turns urgent: 0 for never. */
	readonly urgentUnder: number;
}

/**
 * The header over `game`, whose phase closes at `deadline` on the server's clock, played on its own
 * or as a round of a match (`asRound`).
 */
export function headerOf(game: DilemmaGame, deadline: number | null, asRound = false): HeaderOf {
	if (game.phase === 'game_over') return { count: null, category: null, deadline, urgentUnder: 0 };
	const { view } = game;
	const { cat, catName } = view.dilemma;
	const shown = {
		count: asRound ? null : { n: view.index + 1, total: view.total },
		category: { cat, catName },
	};
	return game.phase === 'choose'
		? { ...shown, deadline: view.closesAt, urgentUnder: TICK_UNDER_SECONDS }
		: { ...shown, deadline, urgentUnder: 0 };
}

/** What the phase comes in again on: the phase and the dilemma, as the production client's. */
export function enterOf({ phase, view }: DilemmaGame): string {
	return `${phase}:${view.index}`;
}

/**
 * Whether the two options show, filling the screen's height, which the game asks for: while a
 * dilemma is picked and revealed, never on the game's end.
 */
export function duelShows(game: DilemmaGame | null): boolean {
	return game?.phase === 'choose' || game?.phase === 'reveal';
}

/**
 * Whether the phase grows wider than the column, up to the production client's widest: while the
 * options show side by side.
 */
export function wideOf(game: DilemmaGame | null, layout: DuelLayout): boolean {
	return duelShows(game) && layout.sideBySide;
}
