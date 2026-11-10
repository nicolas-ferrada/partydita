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
import { IMPOSTOR_CLUE_WORDS } from '@partydita/protocol';
import type { en } from './texts/en';

/** A refusal's text, of the game's own. */
export type RefusalText = Extract<keyof typeof en, `refused.${string}`>;

/** A refusal as the screen keeps it. */
export type Refusal = GameRefusal<RefusalText>;

const REFUSALS: Readonly<Record<string, RefusalText>> = {
	wrong_phase: 'refused.wrongPhase',
	// A vote from the audience with nothing to vote on now, as the room says it for every game.
	too_late: 'refused.wrongPhase',
	not_your_turn: 'refused.notYourTurn',
	clue_empty: 'refused.clueEmpty',
	clue_too_long: 'refused.clueTooLong',
	blocked_word: 'refused.blockedWord',
	clue_repeated: 'refused.clueRepeated',
	clue_contains_word: 'refused.clueContainsWord',
	self_target: 'refused.selfTarget',
	invalid_target: 'refused.invalidTarget',
	self_vote: 'refused.selfVote',
	not_impostor: 'refused.notImpostor',
	invalid_option: 'refused.invalidOption',
	no_attempts: 'refused.noAttempts',
	already_tried: 'refused.alreadyTried',
};

/**
 * The refusal of a code. Any code but these and those every game says alike, as one this app
 * doesn't know, is unexpected.
 */
export function refusalOf(code: string): Refusal {
	return gameRefusalOf(REFUSALS, code);
}

/**
 * One of the game's own refusals as the player reads it: a clue too long says how many words a clue
 * takes.
 */
export function sayOwnRefusal(t: GameTranslate<typeof en>, text: RefusalText): string {
	return text === 'refused.clueTooLong' ? t(text, { words: IMPOSTOR_CLUE_WORDS }) : t(text);
}

/** A refusal as the player reads it. */
export function sayRefusal(
	t: GameTranslate<typeof en>,
	kit: KitTranslate,
	refusal: Refusal,
): string {
	return sayGameRefusal(kit, refusal, (text) => sayOwnRefusal(t, text));
}
