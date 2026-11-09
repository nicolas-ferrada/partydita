// Why the room didn't take one of the game's actions, as the player reads it, from its code, in the
// production client's words. Of one that came too late, game-kit's asks say nothing: the screen has
// moved on. Nor of the production client's quiet ones, which the screen already shows.
import type { GameTranslate } from '@partydita/game-kit';
import type { en } from './texts/en';

/** A refusal's own text, which takes no parameter. */
type PlainRefusal =
	'refused.notHost' | 'refused.noGame' | 'refused.badGuess' | 'refused.blockedWord';

/**
 * A refusal as the screen keeps it: its own text, that the word risked has the wrong number of
 * letters, or that something went wrong, with the code.
 */
export type Refusal =
	| { readonly text: PlainRefusal | 'refused.length' }
	| { readonly text: 'refused.unexpected'; readonly code: string };

const REFUSALS: Readonly<Record<string, PlainRefusal | 'refused.length'>> = {
	not_host: 'refused.notHost',
	no_game: 'refused.noGame',
	bad_guess: 'refused.badGuess',
	blocked_word: 'refused.blockedWord',
	bad_length: 'refused.length',
};

/**
 * The codes the production client says nothing of, since the screen already shows why: the phase
 * or the turn moved on, or someone asked for the letter first.
 */
export const QUIET_CODES = ['wrong_phase', 'not_your_turn', 'already_guessed'] as const;

/** The refusal of a code. Any code but these, as one this app doesn't know, is unexpected. */
export function refusalOf(code: string): Refusal {
	// Only its own keys: a `constructor` code mustn't find Object's.
	const text = Object.prototype.hasOwnProperty.call(REFUSALS, code) ? REFUSALS[code] : undefined;
	return text === undefined ? { text: 'refused.unexpected', code } : { text };
}

/** A refusal as the player reads it, with the word's `tiles`, which a word risked must number. */
export function sayRefusal(t: GameTranslate<typeof en>, refusal: Refusal, tiles: number): string {
	switch (refusal.text) {
		case 'refused.unexpected':
			return t(refusal.text, { code: refusal.code });
		case 'refused.length':
			return tiles === 1 ? t('refused.lengthOne') : t('refused.length', { count: tiles });
		default:
			return t(refusal.text);
	}
}
