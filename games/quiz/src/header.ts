// What Trivia's header says over each phase, as the production client's: the question's number, or
// the game's end, unless the game plays as a round of a match; the question's category, in the
// room's content language, beside it; and the timer. While the question is read alone, the timer
// counts to when its options open, never urgent; once they're open, to when answering closes,
// rather than to the phase's deadline a moment later, urgent in its last seconds; the reveal and
// the podium count to the phase's deadline, never urgent.
import { TICK_UNDER_SECONDS, type GameTranslate } from '@partydita/game-kit';
import type { QuizGame, QuizView } from '@partydita/protocol';
import type { en } from './texts/en';

/**
 * The phase's title, or none as a round of a match (`asRound`), whose banner says which round, as the
 * production client's.
 */
export function titleOf(
	t: GameTranslate<typeof en>,
	{ phase, view }: QuizGame,
	asRound = false,
): string | null {
	if (asRound) return null;
	return phase === 'game_over'
		? t('phase.game_over')
		: t('questionOf', { number: view.index + 1, total: view.total });
}

/** The question's category beside the title, by its id and its name, or none on the podium. */
export function categoryOf(game: QuizGame): { readonly cat: string; readonly name: string } | null {
	if (game.phase === 'game_over') return null;
	const { cat, catName } = game.view.question;
	return { cat, name: catName };
}

/**
 * Whether the question is read alone, its options still closed, at `now` on the server's clock:
 * until they open, and before the clock is known.
 */
export function isReading(view: Pick<QuizView, 'opensAt'>, now: number | null): boolean {
	return now === null || now < view.opensAt;
}

/** The header's timer: what it counts to, and under how many seconds left it turns urgent. */
export interface Countdown {
	/** On the server's clock, or null for no timer. */
	readonly deadline: number | null;
	/** 0 for never. */
	readonly urgentUnder: number;
}

/** The timer over `game`, whose phase closes at `deadline`, at `now` on the server's clock. */
export function countdownOf(
	game: QuizGame,
	deadline: number | null,
	now: number | null,
): Countdown {
	if (game.phase !== 'question') return { deadline, urgentUnder: 0 };
	return isReading(game.view, now)
		? { deadline: game.view.opensAt, urgentUnder: 0 }
		: { deadline: game.view.closesAt, urgentUnder: TICK_UNDER_SECONDS };
}

/** What the phase comes in again on: the phase and the question, never the options opening. */
export function enterOf({ phase, view }: QuizGame): string {
	return `${phase}:${view.index}`;
}
