import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { ProtocolError } from './parse';
import { QUIZ_PHASES, readQuizGame, type QuizPhase } from './quizView';

const a = 'player-a';
const b = 'player-b';
const c = 'player-c';

const question = {
	cat: 'geography',
	catName: 'Geography',
	text: 'What is the capital of Australia?',
	options: ['Sydney', 'Canberra', 'Perth', 'Melbourne'],
	double: false,
};

/**
 * The contract's example: the reveal of question 4 of 10. player-c didn't answer, and the
 * audience's seat answered as one more player.
 */
const reveal = {
	index: 3,
	total: 10,
	players: [a, b, c, AUDIENCE_SEAT],
	scores: { [a]: 2710, [b]: 1630, [c]: 880, [AUDIENCE_SEAT]: 1750 },
	right: { [a]: 3, [b]: 2, [c]: 1, [AUDIENCE_SEAT]: 2 },
	question,
	opensAt: 1762520004200,
	closesAt: 1762520024200,
	answered: [a, b, AUDIENCE_SEAT],
	correct: 1,
	result: {
		choices: { [a]: 1, [b]: 0, [c]: null, [AUDIENCE_SEAT]: 1 },
		points: { [a]: 925, [b]: 0, [c]: 0, [AUDIENCE_SEAT]: 850 },
	},
	history: null,
	winners: [],
	tiebreak: 'none',
	endReason: null,
	options: { answerSec: 20, speed: true, doubleLast: true },
};

/** The same question while it's open: who answered, never what, and no right option yet. */
const open = {
	...reveal,
	scores: { [a]: 1785, [b]: 1630, [c]: 880, [AUDIENCE_SEAT]: 900 },
	right: { [a]: 2, [b]: 2, [c]: 1, [AUDIENCE_SEAT]: 1 },
	answered: [a],
	correct: null,
	result: null,
};

/** A question as the podium lists it, with its right option. */
const past = {
	cat: question.cat,
	catName: question.catName,
	text: question.text,
	options: question.options,
	correct: 1,
};

/** The podium after the last question's reveal. */
const gameOver = {
	...reveal,
	index: 9,
	question: { ...question, double: true },
	history: Array.from({ length: 10 }, () => past),
	winners: [a],
	endReason: 'completed',
};

/**
 * The podium of a game that ended mid-question, as a player left: the question still shows with its
 * right option, with no result, and only the revealed questions are listed.
 */
const stopped = {
	...open,
	players: [a],
	correct: 1,
	history: [past, past, past],
	winners: [a],
	endReason: 'not_enough_players',
};

/** Each phase: views as the server sends them, and views that are off-shape for it. */
const PHASES: { readonly [Phase in QuizPhase]: { good: object[]; offShape: object[] } } = {
	question: {
		good: [
			open,
			{ ...open, answered: [] },
			{ ...open, players: [a, b, c], answered: [b, a, c] },
			{ ...open, index: 9, question: { ...question, double: true } },
			{ ...open, question: { ...question, cat: 'cooking', catName: 'Cocina' } },
		],
		offShape: [
			{ ...open, question: null },
			{ ...open, question: { ...question, options: 'Sydney' } },
			{ ...open, question: { ...question, options: [1, 2, 3, 4] } },
			{ ...open, question: { ...question, double: 'no' } },
			{ ...open, question: { ...question, catName: undefined } },
			{ ...open, opensAt: '1762520004200' },
			{ ...open, closesAt: null },
			{ ...open, answered: null },
			{ ...open, correct: '1' },
			{ ...open, scores: [] },
			{ ...open, right: { [a]: '2' } },
			{ ...open, result: { choices: { [a]: '1' }, points: {} } },
			{ ...open, tiebreak: 'coin_flip' },
			{ ...open, options: { answerSec: '20', speed: true, doubleLast: true } },
		],
	},
	reveal: {
		good: [
			reveal,
			{ ...reveal, correct: 0 },
			{ ...reveal, correct: 3 },
			{ ...reveal, answered: [], result: { choices: { [a]: null }, points: { [a]: 0 } } },
		],
		offShape: [
			{ ...reveal, result: null },
			{ ...reveal, correct: null },
			{ ...reveal, question: null },
			{ ...reveal, correct: 4 },
			{ ...reveal, correct: -1 },
			{ ...reveal, correct: 1.5 },
			{ ...reveal, result: { ...reveal.result, choices: { [a]: '1' } } },
			{ ...reveal, result: { ...reveal.result, points: { [a]: null } } },
			{ ...reveal, result: { choices: reveal.result.choices } },
		],
	},
	game_over: {
		good: [
			gameOver,
			stopped,
			{ ...gameOver, winners: [a, AUDIENCE_SEAT], tiebreak: 'shared' },
			{ ...gameOver, tiebreak: 'right_answers' },
			{ ...stopped, history: [] },
			{ ...stopped, question: null, correct: null },
		],
		offShape: [
			{ ...gameOver, endReason: null },
			{ ...gameOver, endReason: 'host_ended' },
			{ ...gameOver, history: null },
			{ ...gameOver, history: [{ ...past, correct: undefined }] },
			{ ...gameOver, history: [{ ...past, correct: 4 }] },
			{ ...gameOver, history: [{ ...past, options: null }] },
			{ ...gameOver, winners: null },
			{ ...gameOver, tiebreak: null },
		],
	},
};

describe('readQuizGame', () => {
	it('reads the public view in each phase', () => {
		for (const phase of QUIZ_PHASES) {
			for (const view of PHASES[phase].good) {
				expect(readQuizGame({ phase, view }), phase).toEqual({ phase, view });
			}
		}
	});

	it('refuses a view that is off-shape for its phase', () => {
		for (const phase of QUIZ_PHASES) {
			for (const view of PHASES[phase].offShape) {
				expect(() => readQuizGame({ phase, view }), `${phase}: ${JSON.stringify(view)}`).toThrow(
					ProtocolError,
				);
			}
		}
	});

	it('refuses what isn’t a view at all, in any phase', () => {
		for (const phase of QUIZ_PHASES) {
			for (const view of [null, undefined, [], 'question', { ...reveal, options: undefined }]) {
				expect(() => readQuizGame({ phase, view }), phase).toThrow(ProtocolError);
			}
		}
	});

	it('says where a view is off-shape, never what it held', () => {
		expect(() => readQuizGame({ phase: 'question', view: { ...open, question: null } })).toThrow(
			'game.view.question: expected the question, in question',
		);
		expect(() => readQuizGame({ phase: 'reveal', view: { ...reveal, correct: 4 } })).toThrow(
			'game.view.correct: expected one of the question’s options, in reveal',
		);
		expect(() =>
			readQuizGame({
				phase: 'game_over',
				view: { ...gameOver, history: [{ ...past, correct: 4 }] },
			}),
		).toThrow(/^game\.view\.history\[0\]\.correct: expected one of its options$/);
		expect(() =>
			readQuizGame({ phase: 'reveal', view: { ...reveal, result: { choices: {}, points: [] } } }),
		).toThrow(/^game\.view\.result\.points: expected an object$/);
	});

	it('narrows the view by its phase', () => {
		const asked = readQuizGame({ phase: 'question', view: open });
		if (asked?.phase !== 'question') throw new Error('a question view should read as one');
		const options: readonly string[] = asked.view.question.options;
		expect(options).toHaveLength(4);

		const revealed = readQuizGame({ phase: 'reveal', view: reveal });
		if (revealed?.phase !== 'reveal') throw new Error('a reveal view should read as one');
		const correct: number = revealed.view.correct;
		expect(revealed.view.question.options[correct]).toBe('Canberra');
		expect(revealed.view.result.choices[c]).toBeNull();

		const over = readQuizGame({ phase: 'game_over', view: stopped });
		if (over?.phase !== 'game_over') throw new Error('a game_over view should read as one');
		expect(over.view.endReason).toBe('not_enough_players');
		expect(over.view.history).toHaveLength(3);
		expect(over.view.result).toBeNull();
		expect(over.view.question?.options[over.view.correct ?? -1]).toBe('Canberra');
	});

	it('leaves out fields it doesn’t know', () => {
		const game = readQuizGame({
			phase: 'reveal',
			view: { ...reveal, mood: 'tense', question: { ...question, image: 'map.png' } },
		});
		expect(game?.view).toEqual(reveal);
	});

	it('reads a phase this app doesn’t know as unknown, never as a failure', () => {
		for (const phase of ['reading', 'vote', '', 'constructor', 'toString']) {
			expect(readQuizGame({ phase, view: { anything: true } })).toBeNull();
		}
	});
});
