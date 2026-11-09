// Why the room didn't take one of the game's actions, as the player reads it, from its code: the
// game's own codes in its own words, and those every game says alike in game-kit's. Of one that
// came too late, game-kit's asks say nothing: the screen has moved on.
import {
	gameRefusalOf,
	sayGameRefusal,
	type GameRefusal,
	type GameTranslate,
	type KitTranslate,
} from '@partydita/game-kit';
import { TUTTI_FRUTTI_CATEGORY_NAME } from '@partydita/protocol';
import type { en } from './texts/en';

/** A refusal's text, of the game's own. */
export type RefusalText = Extract<keyof typeof en, `refused.${string}`>;

/** A refusal as the screen keeps it. */
export type Refusal = GameRefusal<RefusalText>;

const REFUSALS: Readonly<Record<string, RefusalText>> = {
	wrong_phase: 'refused.wrongPhase',
	too_late: 'refused.tooLate',
	bad_category: 'refused.badCategory',
	blocked_word: 'refused.blockedWord',
	basta_incomplete: 'refused.bastaIncomplete',
	basta_disabled: 'refused.bastaOff',
	too_early: 'refused.tooEarly',
	answer_too_long: 'refused.answerTooLong',
};

/**
 * The refusal of a code. Any code but these and those every game says alike, as one this app
 * doesn't know, is unexpected.
 */
export function refusalOf(code: string): Refusal {
	return gameRefusalOf(REFUSALS, code);
}

/**
 * A refusal as the player reads it: a category's name the game doesn't take says how long one is.
 */
export function sayRefusal(
	t: GameTranslate<typeof en>,
	kit: KitTranslate,
	refusal: Refusal,
): string {
	return sayGameRefusal(kit, refusal, (text) =>
		text === 'refused.badCategory' ? t(text, TUTTI_FRUTTI_CATEGORY_NAME) : t(text),
	);
}
