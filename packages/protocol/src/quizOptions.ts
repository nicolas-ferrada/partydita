// Trivia's options: what the host may pick for it in the lobby, its categories, the presets the
// app offers, and the options as the room holds them.
import { among, arrayOf, number, object, oneOf, string, type Reader } from './parse';
import { selectGame, type Action, type SelectGameErrorCode } from './roomActions';

/**
 * The categories' ids, the same in both content languages, in the order the server's API lists
 * them, which the lobby shows. Their names come in the views during a game, in the room's content
 * language; the lobby names them itself.
 */
export const QUIZ_CATEGORIES = [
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
] as const;

export type QuizCategoryId = (typeof QUIZ_CATEGORIES)[number];

/**
 * The range `room.select_game` takes for the number of questions, as the server's API documents
 * it: it refuses a value outside it with `bad_options`, so `selectQuiz` never sends one. A whole
 * number from `min` to `max`.
 */
export const QUIZ_RANGES = {
	questions: { min: 1, max: 20 },
} as const;

/** The numbers of questions the official lobby offers, as the server's API says it does. */
export const QUIZ_QUESTION_CHOICES = [5, 10, 15, 20] as const;

/** The time to answer each question, in seconds. */
export const QUIZ_ANSWER_SECONDS = [10, 15, 20, 30] as const;

/** Trivia's options, as the room holds them: each one there, defaults filled in. */
export interface QuizOptions {
	/** Questions in the game. */
	readonly questions: number;
	/** The categories the questions come from, each once at most; none means all of them. */
	readonly categories: readonly string[];
	/** One of `QUIZ_ANSWER_SECONDS`. */
	readonly answerSec: number;
	/** A right answer scores more the faster it is; without it, every right answer scores alike. */
	readonly speed: boolean;
	/** The last question counts double, when the game has more than one. */
	readonly doubleLast: boolean;
}

/** What every preset leaves at the server's default: all but the questions and the time. */
const PACE = {
	categories: [],
	speed: true,
	doubleLast: true,
} as const satisfies Omit<QuizOptions, 'questions' | 'answerSec'>;

/**
 * The presets the server's API suggests, Normal at its defaults, each about `QUIZ_PRESET_MINUTES`
 * long. Each sets every option, so the held options alone tell which one matches.
 */
export const QUIZ_PRESETS = {
	quick: { ...PACE, questions: 5, answerSec: 15 },
	normal: { ...PACE, questions: 10, answerSec: 20 },
	long: { ...PACE, questions: 20, answerSec: 20 },
} as const satisfies Readonly<Record<string, QuizOptions>>;

export type QuizPreset = keyof typeof QUIZ_PRESETS;

/** About how long a game at each preset plays, in minutes, as the server's API says it. */
export const QUIZ_PRESET_MINUTES = {
	quick: 2,
	normal: 3,
	long: 6,
} as const satisfies Readonly<Record<QuizPreset, number>>;

const flag = oneOf([true, false]);

// Ids and numbers read as plain strings and numbers, so that a value a newer server takes, such as
// a new category, still reads: only what the app sends is held to the ranges.
const quizOptions: Reader<QuizOptions> = object((options) => ({
	questions: options.required('questions', number),
	categories: options.required('categories', arrayOf(string)),
	answerSec: options.required('answerSec', number),
	speed: options.required('speed', flag),
	doubleLast: options.required('doubleLast', flag),
}));

/**
 * Reads Trivia's options as the room holds them: a `SelectedGame`'s, or a `game_selected`'s.
 * Throws a ProtocolError when they're off-shape.
 */
export function readQuizOptions(options: unknown): QuizOptions {
	return quizOptions(options, 'options');
}

const CATEGORIES: readonly unknown[] = QUIZ_CATEGORIES;

/** Whether each option's value is one `room.select_game` takes. */
const TAKES: { readonly [Key in keyof QuizOptions]: (value: unknown) => boolean } = {
	questions: (value) =>
		Number.isInteger(value) &&
		(value as number) >= QUIZ_RANGES.questions.min &&
		(value as number) <= QUIZ_RANGES.questions.max,
	categories: (value) =>
		Array.isArray(value) &&
		new Set(value).size === value.length &&
		value.every((id) => CATEGORIES.includes(id)),
	answerSec: among(QUIZ_ANSWER_SECONDS),
	speed: (value) => typeof value === 'boolean',
	doubleLast: (value) => typeof value === 'boolean',
};

/**
 * Picks Trivia with these options, from a preset (`QUIZ_PRESETS`) or field by field: one left
 * out takes its default. Null when one is out of its range, which the server would refuse.
 */
export function selectQuiz(options: Partial<QuizOptions> = {}): Action<SelectGameErrorCode> | null {
	const sent: Partial<Record<keyof QuizOptions, unknown>> = {};
	// Only the options the contract defines go out, each checked.
	for (const key of Object.keys(TAKES) as (keyof QuizOptions)[]) {
		const value: unknown = options[key];
		if (value === undefined) continue;
		if (!TAKES[key](value)) return null;
		sent[key] = value;
	}
	return { ...selectGame('quiz'), payload: { gameId: 'quiz', options: sent } };
}
