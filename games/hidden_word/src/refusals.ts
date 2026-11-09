// Why the room didn't take one of the game's actions, as the player reads it, from its code, in the
// production client's words. Of one that came too late, game-kit's asks say nothing: the screen has
// moved on.
import type { GameTranslate } from '@partydita/game-kit';
import type { en } from './texts/en';

/** A refusal's own text, which takes no parameter. */
type PlainRefusal =
	'refused.notHost' | 'refused.noGame' | 'refused.badGuess' | 'refused.blockedWord';

/** A refusal as the screen keeps it: its own text, or that something went wrong, with the code. */
export type Refusal =
	{ readonly text: PlainRefusal } | { readonly text: 'refused.unexpected'; readonly code: string };

const REFUSALS: Readonly<Record<string, PlainRefusal>> = {
	not_host: 'refused.notHost',
	no_game: 'refused.noGame',
	bad_guess: 'refused.badGuess',
	blocked_word: 'refused.blockedWord',
};

/** The refusal of a code. Any code but these, as one this app doesn't know, is unexpected. */
export function refusalOf(code: string): Refusal {
	// Only its own keys: a `constructor` code mustn't find Object's.
	const text = Object.prototype.hasOwnProperty.call(REFUSALS, code) ? REFUSALS[code] : undefined;
	return text === undefined ? { text: 'refused.unexpected', code } : { text };
}

/** A refusal as the player reads it. */
export function sayRefusal(t: GameTranslate<typeof en>, refusal: Refusal): string {
	return refusal.text === 'refused.unexpected'
		? t(refusal.text, { code: refusal.code })
		: t(refusal.text);
}
