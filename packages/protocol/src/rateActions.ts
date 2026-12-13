// What a seated player asks of the running Rate: each action with the round it's for, and the guess
// with the but it's for, so that a late tap never lands on the next; and the codes each may be
// refused with.
import type { RateView } from './rateView';
import type { Action } from './roomActions';

/**
 * A but's shortest and longest length, in characters once the server cleaned it: its control
 * characters taken out, its spaces collapsed, and a leading ellipsis, "but" or "pero" dropped. Out
 * of them is `bad_but`, so the but's field holds no more than `max`.
 */
export const RATE_BUT = { min: 2, max: 80 } as const;

/**
 * A draft of the but (`rateDraftBut`): what the field holds goes out `pauseMs` after the player
 * stops typing, and the server takes one up to `max` characters, as typed.
 */
export const RATE_DRAFT = { max: 160, pauseMs: 1_500 } as const;

/** A guess, a whole number from `min` to `max`: the range the secret numbers are dealt from too. */
export const RATE_GUESS = { min: 1, max: 10 } as const;

/**
 * What a guess scores, by how far it is from the but's number, a game rule the screen says: further
 * scores nothing. The author scores the average of their but's guessers' points.
 */
export const RATE_GUESS_POINTS = { exact: 3, oneAway: 2, twoAway: 1 } as const;

/**
 * Codes any of Rate's actions may be refused with, besides any action's (`ACTION_ERROR_CODES`):
 * - `not_in_game`: the player has no seat in this game, or no number this round.
 * - `stale`: for a round, or a but, that is over. Too late: ignore it.
 */
export const RATE_ERROR_CODES = ['not_in_game', 'stale'] as const;

export type RateErrorCode = (typeof RATE_ERROR_CODES)[number];

/**
 * - `too_late`: the writing is over, and its grace too.
 * - `bad_but`: shorter or longer than `RATE_BUT` once cleaned, with a link or a mention, or with no
 *   letter.
 * - `no_numbers`: it has a digit.
 * - `blocked_word`: a word on the moderation list, a stricter one while someone streams.
 */
export const RATE_WRITE_ERROR_CODES = [
	...RATE_ERROR_CODES,
	'too_late',
	'bad_but',
	'no_numbers',
	'blocked_word',
] as const;

export type RateWriteErrorCode = (typeof RATE_WRITE_ERROR_CODES)[number];

/**
 * - `too_late`: the writing is over, and its grace too.
 * - `bad_but`: longer than `RATE_DRAFT`'s `max`.
 */
export const RATE_DRAFT_ERROR_CODES = [...RATE_ERROR_CODES, 'too_late', 'bad_but'] as const;

export type RateDraftErrorCode = (typeof RATE_DRAFT_ERROR_CODES)[number];

/**
 * - `too_late`: not in `writing`.
 * - `no_ideas_left`: none left to ask for this round, or none was dealt to the player.
 */
export const RATE_IDEA_ERROR_CODES = [...RATE_ERROR_CODES, 'too_late', 'no_ideas_left'] as const;

export type RateIdeaErrorCode = (typeof RATE_IDEA_ERROR_CODES)[number];

/**
 * In the order the server checks them:
 * - `too_late`: not in `rating`.
 * - `stale`: for a but that is over.
 * - `bad_rating`: not a whole number in `RATE_GUESS`.
 * - `own_but`: the but is the player's own.
 */
export const RATE_GUESS_ERROR_CODES = [
	...RATE_ERROR_CODES,
	'too_late',
	'bad_rating',
	'own_but',
] as const;

export type RateGuessErrorCode = (typeof RATE_GUESS_ERROR_CODES)[number];

/** `wrong_phase`: not in the round's result. */
export const RATE_READY_ERROR_CODES = [...RATE_ERROR_CODES, 'wrong_phase'] as const;

export type RateReadyErrorCode = (typeof RATE_READY_ERROR_CODES)[number];

/**
 * - `not_host`: only the host may, and in a public room (`RoomView.public`), which has none, any
 *   player seated in the game, but a bot.
 * - `wrong_phase`: not on the podium.
 */
export const RATE_HOST_ERROR_CODES = [...RATE_ERROR_CODES, 'not_host', 'wrong_phase'] as const;

export type RateHostErrorCode = (typeof RATE_HOST_ERROR_CODES)[number];

/**
 * The player's but, in `writing`, by a player dealt a number, which puts them in the view's
 * `ready`. Sending it again replaces it until the writing closes. The server cleans it first, and
 * the private view shows it back as it kept it.
 */
export function rateWriteBut(round: number, text: string): Action<RateWriteErrorCode> {
	return { type: 'game.write', payload: { round, text }, errors: RATE_WRITE_ERROR_CODES };
}

/**
 * What the but's field holds, as typed, in `writing` (`RATE_DRAFT`); an empty one clears it. The
 * server keeps it silently, in no view. When the writing closes, the last draft of a player who
 * never sent a but plays as theirs if it passes a but's checks.
 */
export function rateDraftBut(round: number, text: string): Action<RateDraftErrorCode> {
	return { type: 'game.draft', payload: { round, text }, errors: RATE_DRAFT_ERROR_CODES };
}

/** Another idea for the player's but, in `writing`, in place of the one they have. */
export function rateAskIdea(round: number): Action<RateIdeaErrorCode> {
	return { type: 'game.idea', payload: { round }, errors: RATE_IDEA_ERROR_CODES };
}

/**
 * Guesses the number of the view's but on screen, in `rating`, by anyone seated but its author. A
 * guess may change until the reveal. Null when `value` isn't a whole number in `RATE_GUESS`, which
 * the server would refuse.
 */
export function rateGuess(
	view: Pick<RateView, 'round' | 'index'>,
	value: number,
): Action<RateGuessErrorCode> | null {
	if (!Number.isInteger(value) || value < RATE_GUESS.min || value > RATE_GUESS.max) return null;
	return {
		type: 'game.rate',
		payload: { round: view.round, index: view.index, value },
		errors: RATE_GUESS_ERROR_CODES,
	};
}

/** "Ready" for the next round, in `round_result`. Saying it again is harmless. */
export function rateSetReady(round: number): Action<RateReadyErrorCode> {
	return { type: 'game.set_ready', payload: { round }, errors: RATE_READY_ERROR_CODES };
}

/**
 * The host, or in a public room anyone seated in the game, leaves the podium now, in `game_over`,
 * and the room goes back to the lobby.
 */
export function rateFinish(round: number): Action<RateHostErrorCode> {
	return { type: 'game.finish', payload: { round }, errors: RATE_HOST_ERROR_CODES };
}
