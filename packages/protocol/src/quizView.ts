// Trivia's phases and its public view, the same for everyone in the room, checked for the phase
// it's in: each phase's screen draws from it.
import { GAME_OVER_PHASE } from './games';
import {
	arrayOf,
	filled,
	nullable,
	number,
	object,
	oneOf,
	ProtocolError,
	recordOf,
	string,
	type Reader,
} from './parse';
import type { GameState } from './roomView';

/**
 * The phases, in the order a question goes through them: the question, its reveal, and after the
 * last one, the podium. The question is read alone before its options open: that isn't a phase of
 * its own, and the view's `opensAt` tells when it ends.
 */
export const QUIZ_PHASES = ['question', 'reveal', GAME_OVER_PHASE] as const;

export type QuizPhase = (typeof QUIZ_PHASES)[number];

/** How a tie at the top was settled: none was, the most right answers, or the win is shared. */
export const QUIZ_TIEBREAKS = ['none', 'right_answers', 'shared'] as const;

export type QuizTiebreak = (typeof QUIZ_TIEBREAKS)[number];

/** Why the game ended: its questions were played, or too few players were left. */
export const QUIZ_END_REASONS = ['completed', 'not_enough_players'] as const;

export type QuizEndReason = (typeof QUIZ_END_REASONS)[number];

/** A question, in the room's content language. */
export interface QuizQuestion {
	/** Its category's id, one of `QUIZ_CATEGORIES`, kept a string so that a newer one still reads. */
	readonly cat: string;
	/** Its category's name. */
	readonly catName: string;
	readonly text: string;
	/**
	 * The options, in the server's order, which every index in the views and actions refers to.
	 * They come with the question, and show only once answering opens (`opensAt`).
	 */
	readonly options: readonly string[];
	/** It counts double. */
	readonly double: boolean;
}

/** What each seated player answered, and scored, for the question just revealed. */
export interface QuizResult {
	/** Each seated player's option, as an index in the server's order; null for no answer. */
	readonly choices: Readonly<Record<string, number | null>>;
	readonly points: Readonly<Record<string, number>>;
}

/** A revealed question, as the podium lists it. */
export interface QuizPastQuestion extends Omit<QuizQuestion, 'double'> {
	/** The right option's index, always one of its options. */
	readonly correct: number;
}

/** The game's options, as it runs with them. */
export interface QuizViewOptions {
	readonly answerSec: number;
	readonly speed: boolean;
	readonly doubleLast: boolean;
}

/**
 * Trivia's public view, the same shape in every phase. Players are ids, and the audience's seat
 * (`AUDIENCE_SEAT`) plays as one more once it's seated: in `players`, `scores`, `right`,
 * `answered`, the result and the winners. Options are indexes in the server's order of the
 * question's. A part a phase always has is checked there (`QuizPhaseViews`).
 */
export interface QuizView {
	/** The current question, from 0; on the podium, the last one. */
	readonly index: number;
	/** Questions in the game. */
	readonly total: number;
	/** The seated players now, in the order they arrived. */
	readonly players: readonly string[];
	/** Everyone's total points: those who left too. */
	readonly scores: Readonly<Record<string, number>>;
	/** Everyone's right answers, which settle a tie at the top. */
	readonly right: Readonly<Record<string, number>>;
	readonly question: QuizQuestion | null;
	/** When answering opens, on the server's clock in ms: the question is read alone until then. */
	readonly opensAt: number;
	/** When answering closes, on the server's clock in ms. */
	readonly closesAt: number;
	/** Who answered the current question, never what. */
	readonly answered: readonly string[];
	/** The right option: none while the question is open. */
	readonly correct: number | null;
	/** In `reveal`, and on the podium when the last question was revealed. */
	readonly result: QuizResult | null;
	/** Every revealed question, in order, on the podium. */
	readonly history: readonly QuizPastQuestion[] | null;
	/** Who won, once any tie is settled, on the podium. */
	readonly winners: readonly string[];
	/** On the podium. */
	readonly tiebreak: QuizTiebreak;
	/** On the podium. */
	readonly endReason: QuizEndReason | null;
	readonly options: QuizViewOptions;
}

/** The public view in each phase, with the parts that phase always has. */
export interface QuizPhaseViews {
	readonly question: QuizView & { readonly question: QuizQuestion };
	/** Its `correct` is always one of the question's options. */
	readonly reveal: QuizView & {
		readonly question: QuizQuestion;
		readonly correct: number;
		readonly result: QuizResult;
	};
	/**
	 * Its result is null when the game ended mid-question: that question still shows with its right
	 * option, and only the revealed ones are listed.
	 */
	readonly game_over: QuizView & {
		readonly history: readonly QuizPastQuestion[];
		readonly endReason: QuizEndReason;
	};
}

/** The running Trivia: its phase, and its public view as that phase has it. */
export type QuizGame = {
	readonly [Phase in QuizPhase]: {
		readonly phase: Phase;
		readonly view: QuizPhaseViews[Phase];
	};
}[QuizPhase];

const ids = arrayOf(string);
const flag = oneOf([true, false]);

/** Whether `index` is one of `options`' indexes. */
function isOptionOf(options: readonly string[], index: number | null): index is number {
	return Number.isInteger(index) && (index as number) >= 0 && (index as number) < options.length;
}

const quizQuestion: Reader<QuizQuestion> = object((question) => ({
	cat: question.required('cat', string),
	catName: question.required('catName', string),
	text: question.required('text', string),
	options: question.required('options', arrayOf(string)),
	double: question.required('double', flag),
}));

const quizResult: Reader<QuizResult> = object((result) => ({
	choices: result.required('choices', recordOf(nullable(number))),
	points: result.required('points', recordOf(number)),
}));

const pastFields: Reader<QuizPastQuestion> = object((past) => ({
	cat: past.required('cat', string),
	catName: past.required('catName', string),
	text: past.required('text', string),
	options: past.required('options', arrayOf(string)),
	correct: past.required('correct', number),
}));

const pastQuestion: Reader<QuizPastQuestion> = (value, at) => {
	const past = pastFields(value, at);
	if (!isOptionOf(past.options, past.correct)) {
		throw new ProtocolError(`${at}.correct`, 'one of its options');
	}
	return past;
};

const viewOptions: Reader<QuizViewOptions> = object((options) => ({
	answerSec: options.required('answerSec', number),
	speed: options.required('speed', flag),
	doubleLast: options.required('doubleLast', flag),
}));

const quizView: Reader<QuizView> = object((view) => ({
	index: view.required('index', number),
	total: view.required('total', number),
	players: view.required('players', ids),
	scores: view.required('scores', recordOf(number)),
	right: view.required('right', recordOf(number)),
	question: view.required('question', nullable(quizQuestion)),
	opensAt: view.required('opensAt', number),
	closesAt: view.required('closesAt', number),
	answered: view.required('answered', ids),
	correct: view.required('correct', nullable(number)),
	result: view.required('result', nullable(quizResult)),
	history: view.required('history', nullable(arrayOf(pastQuestion))),
	winners: view.required('winners', ids),
	tiebreak: view.required('tiebreak', oneOf(QUIZ_TIEBREAKS)),
	endReason: view.required('endReason', nullable(oneOf(QUIZ_END_REASONS))),
	options: view.required('options', viewOptions),
}));

type PhaseCheck<Phase extends QuizPhase> = (view: QuizView, at: string) => QuizPhaseViews[Phase];

const PHASES: { readonly [Phase in QuizPhase]: PhaseCheck<Phase> } = {
	question: (view, at) => ({
		...view,
		question: filled(view.question, `${at}.question`, 'the question, in question'),
	}),
	reveal: (view, at) => {
		const question = filled(view.question, `${at}.question`, 'the question, in reveal');
		const { correct } = view;
		if (!isOptionOf(question.options, correct)) {
			throw new ProtocolError(`${at}.correct`, 'one of the question’s options, in reveal');
		}
		return {
			...view,
			question,
			correct,
			result: filled(view.result, `${at}.result`, 'the result, in reveal'),
		};
	},
	game_over: (view, at) => ({
		...view,
		history: filled(view.history, `${at}.history`, 'the questions played, in game_over'),
		endReason: filled(view.endReason, `${at}.endReason`, 'why it ended, in game_over'),
	}),
};

/**
 * Reads the running Trivia's phase and its public view, checked for that phase. Null for a phase
 * this app doesn't know, as a newer server's, with no failure: the next phase it knows brings a
 * view it can draw. Throws a ProtocolError when the view is off-shape for its phase.
 */
export function readQuizGame(game: Pick<GameState, 'phase' | 'view'>): QuizGame | null {
	if (!(QUIZ_PHASES as readonly string[]).includes(game.phase)) return null;
	const phase = game.phase as QuizPhase;
	const at = 'game.view';
	const check = PHASES[phase] as PhaseCheck<QuizPhase>;
	return { phase, view: check(quizView(game.view, at), at) } as QuizGame;
}
