// Why the room didn't take one of the game's actions, as the player reads it, from its code: the
// game's own codes in its words, and those every game says alike in game-kit's. Of a press its
// moment passed by, as a turn that closed or a reveal that moved on, game-kit's asks say nothing:
// the screen has moved on.
import {
	gameRefusalOf,
	sayGameRefusal,
	type GameRefusal,
	type GameTranslate,
	type KitTranslate,
} from '@partydita/game-kit';
import { DOODLE_TEXT } from '@partydita/protocol';
import type { en } from './texts/en';

/** A refusal's text, of the game's own. */
export type RefusalText = Extract<keyof typeof en, `refused.${string}`>;

/** A refusal as the screen keeps it. */
export type Refusal = GameRefusal<RefusalText>;

const REFUSALS: Readonly<Record<string, RefusalText>> = {
	bad_text: 'refused.badText',
	blocked_word: 'refused.blockedWord',
	bad_drawing: 'refused.badDrawing',
	no_ideas_left: 'refused.noIdeasLeft',
	own_step: 'refused.ownStep',
	bad_step: 'refused.badStep',
	// Only a drawing's report is refused with it, as where the host hid the drawing meanwhile.
	bad_target: 'refused.badTarget',
};

/**
 * The refusal of a code. Any code but these and those every game says alike, as one this app
 * doesn't know, is unexpected.
 */
export function refusalOf(code: string): Refusal {
	return gameRefusalOf(REFUSALS, code);
}

/** A refusal as the player reads it: a text the game doesn't take says how long one may be. */
export function sayRefusal(
	t: GameTranslate<typeof en>,
	kit: KitTranslate,
	refusal: Refusal,
): string {
	return sayGameRefusal(kit, refusal, (text) =>
		text === 'refused.badText' ? t(text, DOODLE_TEXT) : t(text),
	);
}
