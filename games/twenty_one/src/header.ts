// What 21's header says over each phase, as the production client's: the hand's number while it's
// played and settled, and on the game's end its own title, unless the game plays as a round of a
// match; the timer, counting the hand down to its own clock while it's played and the result and
// the podium to the phase's deadline, urgent in its last seconds in every phase. And what the phase
// comes in again on, and while the game needs the screen's height.
import { TICK_UNDER_SECONDS, type GameTranslate } from '@partydita/game-kit';
import type { TwentyOneGame } from '@partydita/protocol';
import type { en } from './texts/en';

/**
 * The phase's title, or none as a round of a match (`asRound`), whose banner says which round, as the
 * production client's.
 */
export function titleOf(
	t: GameTranslate<typeof en>,
	{ phase, view }: TwentyOneGame,
	asRound = false,
): string | null {
	if (asRound) return null;
	return phase === 'game_over'
		? t('phase.game_over')
		: t('handOf', { n: view.hand, total: view.totalHands });
}

/** The header's timer: what it counts to, and under how many seconds left it turns urgent. */
export interface Countdown {
	/** On the server's clock, or null for no timer. */
	readonly deadline: number | null;
	readonly urgentUnder: number;
}

/** The timer over `game`, whose phase closes at `deadline` on the server's clock. */
export function countdownOf(game: TwentyOneGame, deadline: number | null): Countdown {
	return {
		deadline: game.phase === 'play' ? game.view.playEndsAt : deadline,
		urgentUnder: TICK_UNDER_SECONDS,
	};
}

/**
 * What the phase comes in again on, as the production client's: each hand, a hand dealt straight to
 * its result included, and the podium; never the result of the hand on screen.
 */
export function enterOf({ phase, view }: TwentyOneGame): string {
	return phase === 'game_over' ? phase : `hand:${view.hand}`;
}

/**
 * Whether the game needs the screen's height, which on a phone shrinks the strip to its band, so that
 * the hand's actions show under it: from the first hand to the podium, through every hand and its
 * result, so that the strip doesn't shrink and grow back every few seconds; never on the podium.
 */
export function needsHeight(game: TwentyOneGame | null): boolean {
	return game?.phase === 'play' || game?.phase === 'result';
}
