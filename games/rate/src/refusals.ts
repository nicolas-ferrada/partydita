// Why the room didn't take one of the game's actions, as the player reads it, from its code: the
// game's own codes in the production client's words, and those every game says alike in game-kit's.
// Of one that came too late, game-kit's asks say nothing: the screen has moved on. Nor of one for a
// phase that's over, which the production client keeps quiet too.
import {
	gameRefusalOf,
	sayGameRefusal,
	type GameRefusal,
	type GameTranslate,
	type KitTranslate,
} from '@partydita/game-kit';
import { RATE_BUT } from '@partydita/protocol';
import type { en } from './texts/en';

/** A refusal's text, of the game's own. */
export type RefusalText = Extract<keyof typeof en, `refused.${string}`>;

/** A refusal as the screen keeps it. */
export type Refusal = GameRefusal<RefusalText>;

const REFUSALS: Readonly<Record<string, RefusalText>> = {
	bad_but: 'refused.badBut',
	no_numbers: 'refused.noNumbers',
	blocked_word: 'refused.blockedWord',
	no_ideas_left: 'refused.noIdeasLeft',
	own_but: 'refused.ownBut',
};

/**
 * The codes the production client says nothing of, besides those that came too late: the writing,
 * the rating or the round's result is over, which the screen already shows.
 */
export const QUIET_CODES = ['too_late', 'wrong_phase'] as const;

/**
 * The refusal of a code. Any code but these and those every game says alike, as one this app
 * doesn't know, is unexpected.
 */
export function refusalOf(code: string): Refusal {
	return gameRefusalOf(REFUSALS, code);
}

/** A refusal as the player reads it: a but the game doesn't take says how long one may be. */
export function sayRefusal(
	t: GameTranslate<typeof en>,
	kit: KitTranslate,
	refusal: Refusal,
): string {
	return sayGameRefusal(kit, refusal, (text) =>
		text === 'refused.badBut' ? t(text, RATE_BUT) : t(text),
	);
}
