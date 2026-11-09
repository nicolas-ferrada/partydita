// Why the room didn't take one of the game's actions, as the player reads it, from its code. Of one
// that came too late, game-kit's asks say nothing: the screen has moved on.
import type { en } from './texts/en';

/** A refusal's text. */
export type RefusalText = Extract<keyof typeof en, `refused.${string}`>;

const REFUSALS: Readonly<Record<string, RefusalText>> = {
	not_in_game: 'refused.notInGame',
	spectator: 'refused.watching',
	not_host: 'refused.notHost',
	no_game: 'refused.noGame',
	rate_limited: 'refused.rateLimited',
	basta_incomplete: 'refused.bastaIncomplete',
	basta_disabled: 'refused.bastaOff',
	too_early: 'refused.tooEarly',
	too_late: 'refused.tooLate',
	answer_too_long: 'refused.answerTooLong',
};

/** The text of a refusal's code. Any code but these, as one this app doesn't know, is unexpected. */
export function refusalOf(code: string): RefusalText {
	// Only its own keys: a `constructor` code mustn't find Object's.
	return Object.prototype.hasOwnProperty.call(REFUSALS, code)
		? (REFUSALS[code] ?? 'refused.unexpected')
		: 'refused.unexpected';
}
