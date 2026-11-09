// Hidden Word's phases and its public view, the same for everyone in the room, checked for the phase
// it's in: each phase's screen draws from it. The game has nothing private.
import { GAME_OVER_PHASE } from './games';
import type { ImpostorCategory } from './impostorView';
import {
	arrayOf,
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
 * The phases, in the order a word goes through them: its turns, its result, and after the last
 * word, the podium.
 */
export const HIDDEN_WORD_PHASES = ['turn', 'word_result', GAME_OVER_PHASE] as const;

export type HiddenWordPhase = (typeof HIDDEN_WORD_PHASES)[number];

/**
 * A word's category, its only hint, named in the room's content language. Its id is one of the
 * Impostor's (`ImpostorCategoryId`), kept a string so that a newer one still reads. It has no emoji.
 */
export type HiddenWordCategory = Omit<ImpostorCategory, 'emoji'>;

/**
 * How a word ended: someone risked it and was right, a letter uncovered its last tile, or the
 * balloon popped.
 */
export const HIDDEN_WORD_OUTCOMES = ['guessed', 'completed', 'popped'] as const;

export type HiddenWordOutcome = (typeof HIDDEN_WORD_OUTCOMES)[number];

/** Why the game ended: its words were played, or too few players were left. */
export const HIDDEN_WORD_END_REASONS = ['completed', 'not_enough_players'] as const;

export type HiddenWordEndReason = (typeof HIDDEN_WORD_END_REASONS)[number];

/** What just happened, for everyone's screen. Each but a hit is a mistake. */
export type HiddenWordLast =
	/** A letter asked: `hits` is how many tiles it uncovered, 0 for a mistake. Lowercase. */
	| {
			readonly kind: 'letter';
			readonly by: string;
			readonly letter: string;
			readonly hits: number;
	  }
	/** The word risked, uppercase and cleaned up, with the points it scored. */
	| {
			readonly kind: 'guess';
			readonly by: string;
			readonly text: string;
			readonly right: boolean;
			readonly points: number;
	  }
	/** The turn ran out. */
	| { readonly kind: 'timeout'; readonly by: string };

/** A wrong guess at this word, uppercase. */
export interface HiddenWordWrongWord {
	readonly by: string;
	readonly text: string;
}

/** A word's result. */
export interface HiddenWordResult {
	readonly round: number;
	/** The whole word as shown, uppercase with its accents and separators. */
	readonly word: string;
	readonly outcome: HiddenWordOutcome;
	/** Who guessed it or uncovered its last tile; null when the balloon popped. */
	readonly by: string | null;
	/** What each player seated at the word's end won with it. */
	readonly points: Readonly<Record<string, number>>;
}

/** A finished word, as the game remembers it. */
export interface HiddenWordPastWord {
	readonly word: string;
	readonly outcome: HiddenWordOutcome;
	/** Null when the balloon popped. */
	readonly by: string | null;
}

/** The options a screen needs while the game runs. */
export interface HiddenWordViewOptions {
	/** The turn's length in seconds, or `HIDDEN_WORD_AUTO`. */
	readonly turnSec: number;
}

/**
 * Hidden Word's public view, the same shape in every phase. Players are ids, and the audience's
 * seat (`AUDIENCE_SEAT`) plays as one more once it's seated: in `players`, `order`, `scores` and
 * the winners. A part a phase always has is checked there (`HiddenWordPhaseViews`).
 */
export interface HiddenWordView {
	/** The current or last word, from 1. */
	readonly round: number;
	/** Words in the game. */
	readonly totalRounds: number;
	/** The seated players now, in the order they arrived. */
	readonly players: readonly string[];
	/**
	 * This word's turn order, from its first turn. Set as the word starts: one who leaves stays in
	 * it, skipped, and one who sits down later waits for the next word.
	 */
	readonly order: readonly string[];
	/** Everyone's total points, updated with each move: those who left too. */
	readonly scores: Readonly<Record<string, number>>;
	readonly category: HiddenWordCategory;
	/**
	 * One cell per character of the word, uppercase with its accents: separators (a space, a hyphen,
	 * an apostrophe) and uncovered letters as shown, null for a hidden tile. The whole word once it
	 * ended.
	 */
	readonly board: readonly (string | null)[];
	/** The letters that may be asked, lowercase, in the room's content language. */
	readonly alphabet: string;
	/** The letters asked for this word, in order, lowercase. */
	readonly guessed: readonly string[];
	/** The asked letters that are in the word. */
	readonly hits: readonly string[];
	/** This word's mistakes so far. */
	readonly misses: number;
	/** The mistakes that pop this word's balloon. */
	readonly maxMisses: number;
	/** This word's wrong guesses, in order. */
	readonly wrongWords: readonly HiddenWordWrongWord[];
	/** Counts every turn of the game, across words. */
	readonly turn: number;
	/** Whose turn it is, in `turn`. */
	readonly turnOf: string | null;
	/**
	 * Who plays after `turnOf`, in `turn`, or null. Missing when the server doesn't say: then who
	 * comes next is unknown.
	 */
	readonly next?: string | null;
	/** What just happened; null as a word starts. */
	readonly last: HiddenWordLast | null;
	/** Who is ready for the next word, in `word_result`. */
	readonly ready: readonly string[];
	/** The last word's result, in `word_result` and `game_over`. */
	readonly result: HiddenWordResult | null;
	/** Every finished word, in order. */
	readonly history: readonly HiddenWordPastWord[];
	/** Everyone tied at the top, in `game_over`; none when nobody scored. */
	readonly winners: readonly string[];
	/** In `game_over`. */
	readonly endReason: HiddenWordEndReason | null;
	readonly options: HiddenWordViewOptions;
}

/** The public view in each phase, with the parts that phase always has. */
export interface HiddenWordPhaseViews {
	readonly turn: HiddenWordView & { readonly turnOf: string };
	readonly word_result: HiddenWordView & { readonly result: HiddenWordResult };
	/** Its result is null when the game stopped mid-word, whose word then shows whole on the board. */
	readonly game_over: HiddenWordView & { readonly endReason: HiddenWordEndReason };
}

/** The running Hidden Word: its phase, and its public view as that phase has it. */
export type HiddenWordGame = {
	readonly [Phase in HiddenWordPhase]: {
		readonly phase: Phase;
		readonly view: HiddenWordPhaseViews[Phase];
	};
}[HiddenWordPhase];

const ids = arrayOf(string);

export const hiddenWordCategory: Reader<HiddenWordCategory> = object((category) => ({
	id: category.required('id', string),
	name: category.required('name', string),
}));

type LastKind = HiddenWordLast['kind'];

const LASTS: { readonly [Kind in LastKind]: Reader<Extract<HiddenWordLast, { kind: Kind }>> } = {
	letter: object((last) => ({
		kind: 'letter',
		by: last.required('by', string),
		letter: last.required('letter', string),
		hits: last.required('hits', number),
	})),
	guess: object((last) => ({
		kind: 'guess',
		by: last.required('by', string),
		text: last.required('text', string),
		right: last.required('right', oneOf([true, false])),
		points: last.required('points', number),
	})),
	timeout: object((last) => ({ kind: 'timeout', by: last.required('by', string) })),
};

const lastKind: Reader<LastKind> = object((last) =>
	last.required('kind', oneOf(Object.keys(LASTS) as LastKind[])),
);

const last: Reader<HiddenWordLast> = (value, at) => LASTS[lastKind(value, at)](value, at);

const wrongWord: Reader<HiddenWordWrongWord> = object((wrong) => ({
	by: wrong.required('by', string),
	text: wrong.required('text', string),
}));

const wordResult: Reader<HiddenWordResult> = object((result) => ({
	round: result.required('round', number),
	word: result.required('word', string),
	outcome: result.required('outcome', oneOf(HIDDEN_WORD_OUTCOMES)),
	by: result.required('by', nullable(string)),
	points: result.required('points', recordOf(number)),
}));

const pastWord: Reader<HiddenWordPastWord> = object((word) => ({
	word: word.required('word', string),
	outcome: word.required('outcome', oneOf(HIDDEN_WORD_OUTCOMES)),
	by: word.required('by', nullable(string)),
}));

const viewOptions: Reader<HiddenWordViewOptions> = object((options) => ({
	turnSec: options.required('turnSec', number),
}));

const hiddenWordView: Reader<HiddenWordView> = object((view) => ({
	round: view.required('round', number),
	totalRounds: view.required('totalRounds', number),
	players: view.required('players', ids),
	order: view.required('order', ids),
	scores: view.required('scores', recordOf(number)),
	category: view.required('category', hiddenWordCategory),
	board: view.required('board', arrayOf(nullable(string))),
	alphabet: view.required('alphabet', string),
	guessed: view.required('guessed', ids),
	hits: view.required('hits', ids),
	misses: view.required('misses', number),
	maxMisses: view.required('maxMisses', number),
	wrongWords: view.required('wrongWords', arrayOf(wrongWord)),
	turn: view.required('turn', number),
	turnOf: view.required('turnOf', nullable(string)),
	...view.optional('next', nullable(string)),
	last: view.required('last', nullable(last)),
	ready: view.required('ready', ids),
	result: view.required('result', nullable(wordResult)),
	history: view.required('history', arrayOf(pastWord)),
	winners: view.required('winners', ids),
	endReason: view.required('endReason', nullable(oneOf(HIDDEN_WORD_END_REASONS))),
	options: view.required('options', viewOptions),
}));

/** A part the phase always has: null there is off-shape. */
function filled<T>(value: T | null, at: string, expected: string): T {
	if (value === null) throw new ProtocolError(at, expected);
	return value;
}

type PhaseCheck<Phase extends HiddenWordPhase> = (
	view: HiddenWordView,
	at: string,
) => HiddenWordPhaseViews[Phase];

const PHASES: { readonly [Phase in HiddenWordPhase]: PhaseCheck<Phase> } = {
	turn: (view, at) => ({
		...view,
		turnOf: filled(view.turnOf, `${at}.turnOf`, 'whose turn it is, in turn'),
	}),
	word_result: (view, at) => ({
		...view,
		result: filled(view.result, `${at}.result`, 'the word’s result, in word_result'),
	}),
	game_over: (view, at) => ({
		...view,
		endReason: filled(view.endReason, `${at}.endReason`, 'why it ended, in game_over'),
	}),
};

/**
 * A view of the game's earlier rules carries a `rules` field (`"v2"`). Only a game started before
 * an update can still be one, until it ends, and this app doesn't draw it.
 */
function earlierRules(view: unknown): boolean {
	return (
		typeof view === 'object' &&
		view !== null &&
		Object.prototype.hasOwnProperty.call(view, 'rules') &&
		(view as { rules?: unknown }).rules !== undefined
	);
}

/**
 * Reads the running Hidden Word's phase and its public view, checked for that phase. Null for one
 * this app can't show, with no failure: a phase it doesn't know, as a newer server's, whose next
 * phase it knows brings a view it can draw; or a view of the game's earlier rules, which never
 * does, so the game waits for the lobby. Throws a ProtocolError when the view is off-shape for its
 * phase.
 */
export function readHiddenWordGame(game: Pick<GameState, 'phase' | 'view'>): HiddenWordGame | null {
	if (!(HIDDEN_WORD_PHASES as readonly string[]).includes(game.phase)) return null;
	if (earlierRules(game.view)) return null;
	const phase = game.phase as HiddenWordPhase;
	const at = 'game.view';
	const check = PHASES[phase] as PhaseCheck<HiddenWordPhase>;
	return { phase, view: check(hiddenWordView(game.view, at), at) } as HiddenWordGame;
}
