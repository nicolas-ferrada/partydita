// Why the room didn't take one of the game's actions, as the player reads it, from its code. A code
// that says the action came too late (`STALE_ERROR_CODES`) says nothing: the screen has moved on.
import type { GameTranslate } from '@partydita/game-kit';
import { IMPOSTOR_CLUE_WORDS, STALE_ERROR_CODES } from '@partydita/protocol';
import type { en } from './texts/en';

/** A refusal's text. */
export type RefusalText = Extract<keyof typeof en, `refused.${string}`>;

const REFUSALS: Readonly<Record<string, RefusalText>> = {
	not_in_game: 'refused.notInGame',
	wrong_phase: 'refused.wrongPhase',
	not_host: 'refused.notHost',
	not_your_turn: 'refused.notYourTurn',
	clue_empty: 'refused.clueEmpty',
	clue_too_long: 'refused.clueTooLong',
	blocked_word: 'refused.blockedWord',
	clue_repeated: 'refused.clueRepeated',
	clue_contains_word: 'refused.clueContainsWord',
	self_target: 'refused.selfTarget',
	invalid_target: 'refused.invalidTarget',
	rate_limited: 'refused.rateLimited',
	self_vote: 'refused.selfVote',
	not_impostor: 'refused.notImpostor',
	invalid_option: 'refused.invalidOption',
	no_attempts: 'refused.noAttempts',
	already_tried: 'refused.alreadyTried',
	spectator: 'refused.watching',
	no_game: 'refused.noGame',
};

/** Whether a refusal's code says only that the action came too late, which the player isn't told. */
export function isStale(code: string): boolean {
	return (STALE_ERROR_CODES as readonly string[]).includes(code);
}

/** The text of a refusal's code. Any code but these, as one this app doesn't know, is unexpected. */
export function refusalOf(code: string): RefusalText {
	// Only its own keys: a `constructor` code mustn't find Object's.
	return Object.prototype.hasOwnProperty.call(REFUSALS, code)
		? (REFUSALS[code] ?? 'refused.unexpected')
		: 'refused.unexpected';
}

/** A refusal as the player reads it: one too long says how many words a clue takes. */
export function sayRefusal(t: GameTranslate<typeof en>, text: RefusalText): string {
	return text === 'refused.clueTooLong' ? t(text, { words: IMPOSTOR_CLUE_WORDS }) : t(text);
}
