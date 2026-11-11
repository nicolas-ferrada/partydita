// Why the room didn't take one of the game's actions, as the player reads it, from its code: the
// game's own codes in the production client's words, and those every game says alike in game-kit's.
// Of a press its moment passed by, game-kit's asks say nothing: the screen has moved on. Nor of the
// production client's quiet ones, which the screen already shows.
import {
	gameRefusalOf,
	sayGameRefusal,
	type GameRefusal,
	type GameTranslate,
	type KitTranslate,
} from '@partydita/game-kit';
import type { en } from './texts/en';

/**
 * A refusal's own text: a word not allowed, one that isn't letters, or that the word risked has
 * the wrong number of letters.
 */
type RefusalText = 'refused.badGuess' | 'refused.blockedWord' | 'refused.length';

/** A refusal as the screen keeps it. */
export type Refusal = GameRefusal<RefusalText>;

const REFUSALS: Readonly<Record<string, RefusalText>> = {
	bad_guess: 'refused.badGuess',
	blocked_word: 'refused.blockedWord',
	bad_length: 'refused.length',
};

/**
 * The codes the production client says nothing of besides a late press, which game-kit keeps quiet
 * in every game, as the audience's turn closing while someone in it votes, since the screen already
 * shows why: the turn moved on, or someone asked for the letter first.
 */
export const QUIET_CODES = ['not_your_turn', 'already_guessed'] as const;

/**
 * The refusal of a code. Any code but these and those every game says alike, as one this app
 * doesn't know, is unexpected.
 */
export function refusalOf(code: string): Refusal {
	return gameRefusalOf(REFUSALS, code);
}

/** A refusal as the player reads it, with the word's `tiles`, which a word risked must number. */
export function sayRefusal(
	t: GameTranslate<typeof en>,
	kit: KitTranslate,
	refusal: Refusal,
	tiles: number,
): string {
	return sayGameRefusal(kit, refusal, (text) => {
		if (text !== 'refused.length') return t(text);
		return tiles === 1 ? t('refused.lengthOne') : t(text, { count: tiles });
	});
}
