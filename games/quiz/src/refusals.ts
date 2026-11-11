// Why the room didn't take one of the game's actions, as the player reads it, from its code: the
// game's own codes in its own words, and those every game says alike in game-kit's. Of a press
// its moment passed by, game-kit's asks say nothing: the screen has moved on. Nor of the production
// client's quiet one, which the screen already shows. Any other, as a choice that isn't one of the
// question's options, went wrong, and says its code, as the production client does.
import {
	gameRefusalOf,
	sayGameRefusal,
	type GameRefusal,
	type GameTranslate,
	type KitTranslate,
} from '@partydita/game-kit';
import type { en } from './texts/en';

/** A refusal's text, of the game's own. */
export type RefusalText = Extract<keyof typeof en, `refused.${string}`>;

/** A refusal as the screen keeps it. */
export type Refusal = GameRefusal<RefusalText>;

/**
 * An answer before the options opened, as a clock a little behind the server's can send, and one
 * who watches: the latter in the game's own words, which name the question rather than a round.
 */
const REFUSALS: Readonly<Record<string, RefusalText>> = {
	too_early: 'refused.tooEarly',
	spectator: 'refused.watching',
};

/**
 * The code the production client says nothing of besides a late press, which game-kit keeps quiet in
 * every game, since the screen already shows why: the player's first answer, which counts, is already
 * in.
 */
export const QUIET_CODES = ['already_answered'] as const;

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
