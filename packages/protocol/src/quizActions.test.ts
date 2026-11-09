import { describe, expect, it } from 'vitest';
import { GAME_ERROR_CODES } from './games';
import {
	QUIZ_ERROR_CODES,
	QUIZ_REPORT_REASONS,
	quizAnswer,
	quizFinish,
	quizReport,
	type QuizAnswerErrorCode,
	type QuizReportErrorCode,
} from './quizActions';
import type { Action } from './roomActions';

/** The contract's example: question 4, with its options in the server's order. */
const view = {
	index: 3,
	question: {
		cat: 'geography',
		catName: 'Geography',
		text: 'What is the capital of Australia?',
		options: ['Sydney', 'Canberra', 'Perth', 'Melbourne'],
		double: false,
	},
};

/** The payload a built action sends, or null when none was built. */
const payloadOf = (action: Action<string> | null) => (action === null ? null : action.payload);

describe('quizAnswer', () => {
	it('answers one of the question’s options, as its index in the server’s order', () => {
		expect(quizAnswer(view, 1)).toEqual({
			type: 'game.answer',
			payload: { index: 3, choice: 1 },
			errors: expect.any(Array) as unknown,
		});
		for (const choice of view.question.options.keys()) {
			expect(payloadOf(quizAnswer(view, choice)), String(choice)).toEqual({ index: 3, choice });
		}
	});

	it('never answers what isn’t one of the question’s options', () => {
		const outside = [-1, 4, 5, 1.5, Number.NaN, Number.POSITIVE_INFINITY, -0.5];
		for (const choice of outside) expect(quizAnswer(view, choice), String(choice)).toBeNull();
		const two = { ...view, question: { ...view.question, options: ['Yes', 'No'] } };
		expect(payloadOf(quizAnswer(two, 1))).toEqual({ index: 3, choice: 1 });
		expect(quizAnswer(two, 2)).toBeNull();
		const none = { ...view, question: { ...view.question, options: [] } };
		expect(quizAnswer(none, 0)).toBeNull();
	});
});

describe('quizReport', () => {
	it('reports a question for each of the contract’s reasons', () => {
		expect(QUIZ_REPORT_REASONS).toEqual(['wrong', 'unclear', 'other']);
		for (const reason of QUIZ_REPORT_REASONS) {
			expect(payloadOf(quizReport(2, reason)), reason).toEqual({ index: 2, reason });
		}
	});
});

describe('Trivia’s actions', () => {
	/** Every action, with what it sends. */
	const ACTIONS: readonly [Action<string> | null, string, object][] = [
		[quizAnswer(view, 2), 'game.answer', { index: 3, choice: 2 }],
		[quizReport(3, 'unclear'), 'game.report', { index: 3, reason: 'unclear' }],
		[quizFinish(), 'game.finish', {}],
	];

	it('each name their type and carry what the contract asks', () => {
		for (const [action, type, payload] of ACTIONS) {
			expect(action?.type).toBe(type);
			expect(action?.payload, type).toEqual(payload);
		}
	});

	it('may each be refused as from one with no seat', () => {
		for (const [action, type] of ACTIONS) {
			for (const code of QUIZ_ERROR_CODES) expect(action?.errors, type).toContain(code);
		}
		for (const code of QUIZ_ERROR_CODES) expect(GAME_ERROR_CODES).toContain(code);
	});

	it('list the codes each may be refused with besides, as the contract does', () => {
		const besides = (action: Action<string> | null) =>
			action?.errors.filter((code) => !(QUIZ_ERROR_CODES as readonly string[]).includes(code));
		expect(besides(quizAnswer(view, 0))).toEqual([
			'too_late',
			'stale',
			'already_answered',
			'bad_choice',
			'too_early',
		]);
		expect(besides(quizReport(0, 'wrong'))).toEqual(['bad_report']);
		expect(besides(quizFinish())).toEqual(['not_host', 'wrong_phase']);
		const code: QuizAnswerErrorCode = 'too_early';
		// @ts-expect-error: a report is never refused as early.
		const other: QuizReportErrorCode = 'too_early';
		expect(quizAnswer(view, 0)?.errors).toContain(code);
		expect(quizReport(0, 'wrong').errors).not.toContain(other);
	});
});
