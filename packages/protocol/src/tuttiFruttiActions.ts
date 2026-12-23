// What a seated player asks of the running Tutti Frutti: each action with the round it's for, and
// the review's category where it takes one, so that a late tap never lands on the next; and the
// codes each may be refused with.
import type { Action } from './roomActions';

/**
 * An answer's longest length, in characters once its control characters are taken out and its
 * spaces collapsed and trimmed: one answer longer refuses the whole sheet (`answer_too_long`),
 * without saying which, so the answer's field holds no more.
 */
export const TUTTI_FRUTTI_ANSWER_MAX = 40;

/**
 * Codes any of Tutti Frutti's actions may be refused with, besides any action's
 * (`ACTION_ERROR_CODES`):
 * - `not_in_game`: the player has no seat in this game.
 * - `stale`: for a round, or a category of the review, that is over. Too late: ignore it.
 */
export const TUTTI_FRUTTI_ERROR_CODES = ['not_in_game', 'stale'] as const;

export type TuttiFruttiErrorCode = (typeof TUTTI_FRUTTI_ERROR_CODES)[number];

/**
 * - `too_late`: the players' categories are closed.
 * - `blocked_word`: a word on the moderation list, a stricter one while someone streams.
 * - `bad_category`: not a name the game takes (`isTuttiFruttiCategoryName`).
 */
export const TUTTI_FRUTTI_CATEGORY_ERROR_CODES = [
	...TUTTI_FRUTTI_ERROR_CODES,
	'too_late',
	'blocked_word',
	'bad_category',
] as const;

export type TuttiFruttiCategoryErrorCode = (typeof TUTTI_FRUTTI_CATEGORY_ERROR_CODES)[number];

/**
 * - `too_late`: the writing is over, and its grace too.
 * - `bad_answers`: the answers aren't an object of strings.
 * - `unknown_category`: an answer for a category this game doesn't play.
 * - `answer_too_long`: an answer over `TUTTI_FRUTTI_ANSWER_MAX`.
 */
export const TUTTI_FRUTTI_SAVE_ERROR_CODES = [
	...TUTTI_FRUTTI_ERROR_CODES,
	'too_late',
	'bad_answers',
	'unknown_category',
	'answer_too_long',
] as const;

export type TuttiFruttiSaveErrorCode = (typeof TUTTI_FRUTTI_SAVE_ERROR_CODES)[number];

/**
 * A save's codes, and:
 * - `basta_disabled`: nobody may call it in this game.
 * - `too_early`: typing hasn't opened yet.
 * - `basta_incomplete`: not enough categories filled with the letter, as the server has them.
 * - `blocked_word`: the same, where one the player filled has a word that isn't allowed.
 */
export const TUTTI_FRUTTI_BASTA_ERROR_CODES = [
	...TUTTI_FRUTTI_SAVE_ERROR_CODES,
	'basta_disabled',
	'too_early',
	'basta_incomplete',
	'blocked_word',
] as const;

export type TuttiFruttiBastaErrorCode = (typeof TUTTI_FRUTTI_BASTA_ERROR_CODES)[number];

/**
 * - `wrong_phase`: not in the review.
 * - `not_votable`: no such group in the category under review.
 * - `own_answer`: the player wrote it.
 */
export const TUTTI_FRUTTI_OBJECTION_ERROR_CODES = [
	...TUTTI_FRUTTI_ERROR_CODES,
	'wrong_phase',
	'not_votable',
	'own_answer',
] as const;

export type TuttiFruttiObjectionErrorCode = (typeof TUTTI_FRUTTI_OBJECTION_ERROR_CODES)[number];

/** `wrong_phase`: not in the review or the round's result. */
export const TUTTI_FRUTTI_READY_ERROR_CODES = [...TUTTI_FRUTTI_ERROR_CODES, 'wrong_phase'] as const;

export type TuttiFruttiReadyErrorCode = (typeof TUTTI_FRUTTI_READY_ERROR_CODES)[number];

/**
 * - `wrong_phase`: not on the podium.
 * - `not_host`: only the host may, and in a public room (`RoomView.public`), which has none, any
 *   player seated in the game, but a bot.
 */
export const TUTTI_FRUTTI_HOST_ERROR_CODES = [
	...TUTTI_FRUTTI_ERROR_CODES,
	'wrong_phase',
	'not_host',
] as const;

export type TuttiFruttiHostErrorCode = (typeof TUTTI_FRUTTI_HOST_ERROR_CODES)[number];

/** Answers by category id, an empty one clearing its category. */
type Sheet = Readonly<Record<string, string>>;

/**
 * The player's category for everyone to play, in `category_write`, which comes before round 1:
 * its round is 0. Writing it again replaces it.
 */
export function tuttiFruttiWriteCategory(name: string): Action<TuttiFruttiCategoryErrorCode> {
	return {
		type: 'game.write_category',
		payload: { round: 0, name },
		errors: TUTTI_FRUTTI_CATEGORY_ERROR_CODES,
	};
}

/**
 * The player's answers, in `writing` and `closing`. Send the whole sheet each time a field rests,
 * never at each key, and once more as the writing closes: only what the server has then counts.
 * Send it without `at_step`: its round guards it, and the last save must land even when the phase
 * moved to `closing`.
 */
export function tuttiFruttiSaveAnswers(
	round: number,
	answers: Sheet,
): Action<TuttiFruttiSaveErrorCode> {
	return {
		type: 'game.save_answers',
		payload: { round, answers },
		errors: TUTTI_FRUTTI_SAVE_ERROR_CODES,
	};
}

/**
 * ¡Basta!, in `writing`, with the whole sheet, which closes the writing for everyone when the
 * server finds it full enough. In `closing`, or after the clock ran out, it only saves. Refused, it
 * saves nothing either: keep saving the answers. Send it without `at_step`, as a save.
 */
export function tuttiFruttiCallBasta(
	round: number,
	answers: Sheet,
): Action<TuttiFruttiBastaErrorCode> {
	return {
		type: 'game.call_basta',
		payload: { round, answers },
		errors: TUTTI_FRUTTI_BASTA_ERROR_CODES,
	};
}

/**
 * Sets or clears the player's objection to a group of the category under review (`index`, the
 * view's `reviewIndex`), until its step closes. It sets, never toggles: sent again, it changes
 * nothing.
 */
export function tuttiFruttiSetObjection(
	round: number,
	index: number,
	group: number,
	objecting: boolean,
): Action<TuttiFruttiObjectionErrorCode> {
	return {
		type: 'game.set_objection',
		payload: { round, index, group, objecting },
		errors: TUTTI_FRUTTI_OBJECTION_ERROR_CODES,
	};
}

/** The player is done with the category under review (`index`). It can't be taken back. */
export function tuttiFruttiReviewReady(
	round: number,
	index: number,
): Action<TuttiFruttiReadyErrorCode> {
	return {
		type: 'game.set_ready',
		payload: { round, index },
		errors: TUTTI_FRUTTI_READY_ERROR_CODES,
	};
}

/** The player is done with the round's result, in `round_result`. It can't be taken back. */
export function tuttiFruttiResultReady(round: number): Action<TuttiFruttiReadyErrorCode> {
	return { type: 'game.set_ready', payload: { round }, errors: TUTTI_FRUTTI_READY_ERROR_CODES };
}

/**
 * The host, or in a public room anyone seated in the game, leaves the podium now, in `game_over`,
 * and the room goes back to the lobby.
 */
export function tuttiFruttiFinish(round: number): Action<TuttiFruttiHostErrorCode> {
	return { type: 'game.finish', payload: { round }, errors: TUTTI_FRUTTI_HOST_ERROR_CODES };
}
