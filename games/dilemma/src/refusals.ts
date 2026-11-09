// Why the room didn't take one of the game's actions, as the player reads it, from its code: the
// game's own words for one who watches, and game-kit's for those every game says alike. Of one that
// came too late, game-kit's asks say nothing: the screen has moved on. Nor of the production client's
// quiet ones, which the screen already shows.
import {
	gameRefusalOf,
	sayGameRefusal,
	type GameRefusal,
	type GameTranslate,
	type KitTranslate,
} from '@partydita/game-kit';
import type { en } from './texts/en';

/** A refusal's own text: one who watches this dilemma. */
type RefusalText = 'refused.watching';

/** A refusal as the screen keeps it. */
export type Refusal = GameRefusal<RefusalText>;

const REFUSALS: Readonly<Record<string, RefusalText>> = {
	spectator: 'refused.watching',
};

/**
 * The codes the production client says nothing of, since the screen already shows why: the pick
 * closed, or the podium is over.
 */
export const QUIET_CODES = ['too_late', 'wrong_phase'] as const;

/**
 * The refusal of a code. Any code but these and those every game says alike, as one this app
 * doesn't know, is unexpected.
 */
export function refusalOf(code: string): Refusal {
	return gameRefusalOf(REFUSALS, code);
}

/** A refusal as the player reads it. */
export function sayRefusal(
	t: GameTranslate<typeof en>,
	kit: KitTranslate,
	refusal: Refusal,
): string {
	return sayGameRefusal(kit, refusal, (text) => t(text));
}
