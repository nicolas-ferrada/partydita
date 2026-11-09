import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import {
	QUIZ_ANSWER_SECONDS,
	QUIZ_CATEGORIES,
	QUIZ_PRESET_MINUTES,
	QUIZ_PRESETS,
	QUIZ_QUESTION_CHOICES,
	QUIZ_RANGES,
	readQuizOptions,
	selectQuiz,
	type QuizOptions,
} from './quizOptions';
import { SELECT_GAME_ERROR_CODES } from './roomActions';

/** The options as the room holds them, defaults filled in: the contract's example. */
const held: QuizOptions = {
	questions: 10,
	categories: ['geography', 'games', 'curiosities'],
	answerSec: 20,
	speed: true,
	doubleLast: true,
};

/** The options a built action sends, or null when none was built. */
const sent = (options: Partial<QuizOptions>) => {
	const action = selectQuiz(options);
	return action === null ? null : (action.payload as { options: unknown }).options;
};

describe('Trivia’s options', () => {
	it('name the contract’s categories, in its order', () => {
		expect(QUIZ_CATEGORIES).toEqual([
			'geography',
			'history',
			'science',
			'sports',
			'screen',
			'culture',
			'games',
			'internet',
			'anime_comics',
			'latam',
			'curiosities',
		]);
	});

	it('take the contract’s values: 1 to 20 questions, and 10, 15, 20 or 30 s to answer', () => {
		expect(QUIZ_RANGES).toEqual({ questions: { min: 1, max: 20 } });
		expect(QUIZ_ANSWER_SECONDS).toEqual([10, 15, 20, 30]);
	});

	it('offer the questions the official lobby offers, each within the range', () => {
		expect(QUIZ_QUESTION_CHOICES).toEqual([5, 10, 15, 20]);
		for (const questions of QUIZ_QUESTION_CHOICES) {
			expect(questions).toBeGreaterThanOrEqual(QUIZ_RANGES.questions.min);
			expect(questions).toBeLessThanOrEqual(QUIZ_RANGES.questions.max);
		}
	});

	it('suggest the contract’s presets, each setting every option', () => {
		const pace = { categories: [], speed: true, doubleLast: true };
		expect(QUIZ_PRESETS).toEqual({
			quick: { ...pace, questions: 5, answerSec: 15 },
			normal: { ...pace, questions: 10, answerSec: 20 },
			long: { ...pace, questions: 20, answerSec: 20 },
		});
		for (const preset of Object.values(QUIZ_PRESETS)) {
			expect(Object.keys(preset).sort()).toEqual(Object.keys(held).sort());
			expect(QUIZ_QUESTION_CHOICES).toContain(preset.questions);
		}
	});

	it('say about how long each preset plays, as the contract does', () => {
		expect(QUIZ_PRESET_MINUTES).toEqual({ quick: 2, normal: 3, long: 6 });
		expect(Object.keys(QUIZ_PRESET_MINUTES)).toEqual(Object.keys(QUIZ_PRESETS));
	});
});

describe('readQuizOptions', () => {
	it('reads the options as the room holds them', () => {
		expect(readQuizOptions(held)).toEqual(held);
		expect(readQuizOptions(QUIZ_PRESETS.normal)).toEqual(QUIZ_PRESETS.normal);
	});

	it('reads a value a newer server takes, and leaves out options it doesn’t know', () => {
		const newer = { ...held, questions: 30, answerSec: 45, categories: ['cooking'], hints: true };
		expect(readQuizOptions(newer)).toEqual({
			...held,
			questions: 30,
			answerSec: 45,
			categories: ['cooking'],
		});
	});

	it('refuses off-shape options', () => {
		const offShape = [
			null,
			undefined,
			10,
			[],
			{ ...held, questions: '10' },
			{ ...held, categories: 'geography' },
			{ ...held, categories: [3] },
			{ ...held, answerSec: undefined },
			{ ...held, speed: 'yes' },
			{ ...held, doubleLast: null },
		];
		for (const value of offShape) {
			expect(() => readQuizOptions(value), JSON.stringify(value)).toThrow(ProtocolError);
		}
	});
});

describe('selectQuiz', () => {
	it('picks Trivia from each preset, with every option', () => {
		expect(selectQuiz(QUIZ_PRESETS.quick)).toEqual({
			type: 'room.select_game',
			payload: { gameId: 'quiz', options: QUIZ_PRESETS.quick },
			errors: SELECT_GAME_ERROR_CODES,
		});
		expect(sent(QUIZ_PRESETS.normal)).toEqual(QUIZ_PRESETS.normal);
		expect(sent(QUIZ_PRESETS.long)).toEqual(QUIZ_PRESETS.long);
	});

	it('picks it field by field, or at its defaults', () => {
		expect(sent(held)).toEqual(held);
		expect(sent({ ...QUIZ_PRESETS.quick, speed: false })).toEqual({
			...QUIZ_PRESETS.quick,
			speed: false,
		});
		expect(sent({ categories: ['latam'] })).toEqual({ categories: ['latam'] });
		expect(sent({})).toEqual({});
		expect(selectQuiz()).toEqual(selectQuiz({}));
		expect(sent({ questions: undefined } as unknown as Partial<QuizOptions>)).toEqual({});
	});

	it('sends every value within the ranges, at each edge', () => {
		const { questions } = QUIZ_RANGES;
		const within: Partial<QuizOptions>[] = [
			{ questions: questions.min },
			{ questions: questions.max },
			...QUIZ_QUESTION_CHOICES.map((count) => ({ questions: count })),
			{ categories: [] },
			{ categories: [...QUIZ_CATEGORIES] },
			...QUIZ_CATEGORIES.map((id) => ({ categories: [id] })),
			{ categories: ['curiosities', 'geography'] },
			...QUIZ_ANSWER_SECONDS.map((answerSec) => ({ answerSec })),
			{ speed: true },
			{ speed: false },
			{ doubleLast: true },
			{ doubleLast: false },
		];
		for (const options of within) expect(sent(options), JSON.stringify(options)).toEqual(options);
	});

	it('never sends a value out of its range', () => {
		const { questions } = QUIZ_RANGES;
		const outside = [
			{ questions: questions.min - 1 },
			{ questions: questions.max + 1 },
			{ questions: 1.5 },
			{ questions: Number.NaN },
			{ questions: Number.POSITIVE_INFINITY },
			{ questions: '10' },
			{ categories: ['cooking'] },
			{ categories: ['geography', 'Geography'] },
			{ categories: ['geography', 'history', 'geography'] },
			{ categories: [...QUIZ_CATEGORIES, 'latam'] },
			{ categories: 'geography' },
			{ categories: [3] },
			{ categories: null },
			{ answerSec: 25 },
			{ answerSec: 0 },
			{ answerSec: 60 },
			{ answerSec: '20' },
			{ speed: 'true' },
			{ speed: 1 },
			{ speed: null },
			{ doubleLast: 'false' },
			{ doubleLast: 0 },
			{ ...held, questions: null },
		];
		for (const options of outside) {
			expect(selectQuiz(options as Partial<QuizOptions>), JSON.stringify(options)).toBeNull();
		}
	});

	it('sends only the options the contract defines', () => {
		const extra = { questions: 5, hints: true } as Partial<QuizOptions>;
		expect(sent(extra)).toEqual({ questions: 5 });
	});
});
