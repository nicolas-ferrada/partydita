// What a seated player asks of the running Trivia: each action with the question it's for, so that
// a late tap never lands on the next; and the codes each may be refused with.
import type { QuizPhaseViews } from './quizView';
import type { Action } from './roomActions';

/**
 * Codes any of Trivia's actions may be refused with, besides any action's (`ACTION_ERROR_CODES`):
 * `not_in_game`, the player has no seat in this game.
 */
export const QUIZ_ERROR_CODES = ['not_in_game'] as const;

export type QuizErrorCode = (typeof QUIZ_ERROR_CODES)[number];

/**
 * In the order the server checks them:
 * - `too_late`: not in `question`, or after answering closed and its grace.
 * - `stale`: for a question that is over. Too late: ignore it.
 * - `already_answered`: the player answered this question already. The first answer counts.
 * - `bad_choice`: not one of the question's options.
 * - `too_early`: before answering opens (`opensAt`).
 */
export const QUIZ_ANSWER_ERROR_CODES = [
	...QUIZ_ERROR_CODES,
	'too_late',
	'stale',
	'already_answered',
	'bad_choice',
	'too_early',
] as const;

export type QuizAnswerErrorCode = (typeof QUIZ_ANSWER_ERROR_CODES)[number];

/** Why a question is reported: its answer is wrong, it's unclear, or something else. */
export const QUIZ_REPORT_REASONS = ['wrong', 'unclear', 'other'] as const;

export type QuizReportReason = (typeof QUIZ_REPORT_REASONS)[number];

/** `bad_report`: not a revealed question, or not one of the reasons. */
export const QUIZ_REPORT_ERROR_CODES = [...QUIZ_ERROR_CODES, 'bad_report'] as const;

export type QuizReportErrorCode = (typeof QUIZ_REPORT_ERROR_CODES)[number];

/**
 * - `not_host`: only the host may, and in a public room (`RoomView.public`), which has none, any
 *   player seated in the game, but a bot.
 * - `wrong_phase`: not on the podium.
 */
export const QUIZ_HOST_ERROR_CODES = [...QUIZ_ERROR_CODES, 'not_host', 'wrong_phase'] as const;

export type QuizHostErrorCode = (typeof QUIZ_HOST_ERROR_CODES)[number];

/**
 * Answers the view's question, in `question` once answering opens, with the option at `choice` in
 * the server's order, whatever order the screen shows them in. Null when `choice` isn't one of the
 * question's options, which the server would refuse. The first answer counts.
 */
export function quizAnswer(
	view: Pick<QuizPhaseViews['question'], 'index' | 'question'>,
	choice: number,
): Action<QuizAnswerErrorCode> | null {
	const { options } = view.question;
	if (!Number.isInteger(choice) || choice < 0 || choice >= options.length) return null;
	return {
		type: 'game.answer',
		payload: { index: view.index, choice },
		errors: QUIZ_ANSWER_ERROR_CODES,
	};
}

/**
 * Reports a revealed question (`index`) for review, in any phase. Nothing changes in the views:
 * the answer is an `ack`. Send it without `at_step`: its index guards it, so a report picked as
 * the reveal ends still lands.
 */
export function quizReport(index: number, reason: QuizReportReason): Action<QuizReportErrorCode> {
	return { type: 'game.report', payload: { index, reason }, errors: QUIZ_REPORT_ERROR_CODES };
}

/**
 * The host, or in a public room anyone seated in the game, leaves the podium now, in `game_over`,
 * and the room goes back to the lobby.
 */
export function quizFinish(): Action<QuizHostErrorCode> {
	return { type: 'game.finish', payload: {}, errors: QUIZ_HOST_ERROR_CODES };
}
