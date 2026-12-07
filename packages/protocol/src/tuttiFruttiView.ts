// Tutti Frutti's phases and its public view, the same for everyone in the room, checked for the
// phase it's in: each phase's screen draws from it.
import { GAME_OVER_PHASE } from './games';
import {
	arrayOf,
	nullable,
	number,
	object,
	oneOf,
	filled,
	ProtocolError,
	recordOf,
	string,
	type Reader,
} from './parse';
import type { GameState } from './roomView';
import { TUTTI_FRUTTI_BASTA_MODES, type TuttiFruttiBastaMode } from './tuttiFruttiOptions';

/**
 * The phases, in the order a game goes through them. `category_write` only once, before round 1,
 * and only in `players` mode; `category_draw` then too, and with `changeEachRound` before each later
 * round as well, only while 2 or more players' categories no round played are left; `closing` only
 * after a ¡Basta!; `review` only with something to vote on.
 */
export const TUTTI_FRUTTI_PHASES = [
	'category_write',
	'category_draw',
	'writing',
	'closing',
	'review',
	'round_result',
	GAME_OVER_PHASE,
] as const;

export type TuttiFruttiPhase = (typeof TUTTI_FRUTTI_PHASES)[number];

/** A category played, named in the room's content language. */
export interface TuttiFruttiCategory {
	/** A deck id, `custom_<n>` for one of the host's own, or `player_<n>` for one a player wrote. */
	readonly id: string;
	readonly name: string;
	/** A short note under the name, for some of the deck's. */
	readonly hint?: string;
	/** Who wrote a player's category, which is secret until `game_over`. */
	readonly by?: string;
}

/** One of the players' categories in the draw, never with who wrote it. */
export interface TuttiFruttiCandidate {
	readonly id: string;
	readonly name: string;
}

/** How the writing closed: someone called ¡Basta!, or the clock ran out. */
export const TUTTI_FRUTTI_CLOSINGS = ['basta', 'timeout'] as const;

export type TuttiFruttiClosing = (typeof TUTTI_FRUTTI_CLOSINGS)[number];

/** Equal right-letter answers, with one vote. */
export interface TuttiFruttiGroup {
	/** Its index in its category's groups, which an objection names. */
	readonly id: number;
	/** As most of its authors spelled it. */
	readonly text: string;
	readonly authors: readonly string[];
	/** `article`: it starts with the letter only through a leading article. It's voted all the same. */
	readonly flag: 'article' | null;
	/** Who objects to it now. Only the category under review takes objections. */
	readonly objectors: readonly string[];
	/** Whether it stands, once its category is resolved. */
	readonly valid: boolean | null;
	/** What each of its authors scores, once its category is resolved. */
	readonly points: number | null;
	// Where it stands now, with who is here, only on the category under review, and absent anywhere
	// else. The server counts them again as who is here changes; its step's close decides.
	/** What each of its authors scores if it stands. */
	readonly worth?: number;
	/** The objections that count now. */
	readonly against?: number;
	/** How many objections void it now, or null when nobody who may object is here. */
	readonly need?: number | null;
	/** Whether it's voided as things stand. */
	readonly voided?: boolean;
}

/** An answer that doesn't start with the letter: it scores nothing, and isn't voted. */
export interface TuttiFruttiWrongLetter {
	readonly playerId: string;
	readonly text: string;
}

/** A category of the round, under review or reviewed. */
export interface TuttiFruttiReviewCategory {
	readonly id: string;
	readonly name: string;
	/** Sorted by their text. */
	readonly groups: readonly TuttiFruttiGroup[];
	readonly wrongLetter: readonly TuttiFruttiWrongLetter[];
	/** Who wrote a blocked word: it scores nothing, and its text is never sent. */
	readonly blocked: readonly string[];
	/** Who gave no answer, or one too short to count. */
	readonly empty: readonly string[];
	/** How many right-letter answers it had before the vote. */
	readonly answered: number;
	/** Whether anyone can object to anything here: only such a category gets a step of the review. */
	readonly votable: boolean;
	readonly resolved: boolean;
}

/** An answer that was the only right-letter one in its category, and stood. */
export interface TuttiFruttiHighlight {
	readonly playerId: string;
	readonly categoryId: string;
	readonly text: string;
	readonly points: number;
}

/** A round's points. */
export interface TuttiFruttiRoundResult {
	readonly round: number;
	readonly letter: string;
	readonly closedBy: TuttiFruttiClosing;
	/** Who called a ¡Basta! that held, or null when the clock ran out. */
	readonly bastaBy: string | null;
	/**
	 * By player, then by category, the points of each answer that reached a group, before the
	 * ¡Basta! penalty. One that didn't is missing: it scored nothing.
	 */
	readonly byCategory: Readonly<Record<string, Readonly<Record<string, number>>>>;
	/** By player, the round's points, after the ¡Basta! penalty. */
	readonly points: Readonly<Record<string, number>>;
	/** Who called ¡Basta! and scores nothing this round for it, or null. */
	readonly bastaPenalty: string | null;
	readonly highlights: readonly TuttiFruttiHighlight[];
}

/** How a tie at the top was settled: there was none, the most unique answers, or it's shared. */
export const TUTTI_FRUTTI_TIEBREAKS = ['none', 'unique_answers', 'shared'] as const;

export type TuttiFruttiTiebreak = (typeof TUTTI_FRUTTI_TIEBREAKS)[number];

/** Why the game ended: its rounds were played, or too few players were left. */
export const TUTTI_FRUTTI_END_REASONS = ['completed', 'not_enough_players'] as const;

export type TuttiFruttiEndReason = (typeof TUTTI_FRUTTI_END_REASONS)[number];

/** The options a screen needs while the game runs. */
export interface TuttiFruttiViewOptions {
	readonly bastaMode: TuttiFruttiBastaMode;
	readonly bonus: boolean;
	readonly responsibleBasta: boolean;
}

/**
 * Tutti Frutti's public view, the same shape in every phase. Players are ids, and the audience's
 * seat (`AUDIENCE_SEAT`) shows in the scores, the review, the results and the winners, never in
 * `players` or `ready`. A part a phase always has is checked there (`TuttiFruttiPhaseViews`).
 */
export interface TuttiFruttiView {
	/** From 1, and 0 before round 1. A draw between rounds still holds the last round's. */
	readonly round: number;
	readonly totalRounds: number;
	/** The seated players, in the order they arrived. */
	readonly players: readonly string[];
	/** Everyone's total points: those who left too, and the audience's seat once it played. */
	readonly scores: Readonly<Record<string, number>>;
	/** Everyone's unique answers so far, the first tiebreak. */
	readonly unique: Readonly<Record<string, number>>;
	/**
	 * The round's letter, uppercase, or empty before round 1. A draw between rounds still holds the
	 * last round's.
	 */
	readonly letter: string;
	/**
	 * The categories played, in their order on the sheet. None before round 1, and a draw between
	 * rounds still holds the last round's. In `game_over`, the last round's from the deck or the
	 * host's, then every player's category the game played, in the order played.
	 */
	readonly categories: readonly TuttiFruttiCategory[];
	/** The players' categories in the draw, in `category_draw`: those no round played yet. */
	readonly candidates: readonly TuttiFruttiCandidate[] | null;
	/** The candidate's id the draw lands on, in `category_draw`. */
	readonly drawn: string | null;
	/** The leading words that don't count for the letter, in the room's content language. */
	readonly articles: readonly string[];
	/** When typing opens, on the server's clock, or 0 before round 1. */
	readonly inputOpensAt: number;
	/** When the writing's time runs out, on the server's clock, which its timer shows. */
	readonly writeEndsAt: number;
	/** Who called ¡Basta! this round. */
	readonly bastaBy: string | null;
	/** After a ¡Basta!, when the answers stop being taken, on the server's clock. */
	readonly closingAt: number | null;
	/** How the writing closed, or null while it's open with no ¡Basta!. */
	readonly closedBy: TuttiFruttiClosing | null;
	/** Every category of the round, in `review` and `round_result`. */
	readonly review: readonly TuttiFruttiReviewCategory[] | null;
	/** The category under review, in `review`, and the last reviewed, in `round_result`. */
	readonly reviewIndex: number;
	/** Who is done, in `category_write`, in the review's step, and in `round_result`. */
	readonly ready: readonly string[];
	/** This round's points, in `round_result`, and the last round's, in `game_over`. */
	readonly result: TuttiFruttiRoundResult | null;
	/** Everyone at the top, in `game_over`. */
	readonly winners: readonly string[];
	readonly tiebreak: TuttiFruttiTiebreak;
	/** In `game_over`. */
	readonly endReason: TuttiFruttiEndReason | null;
	readonly options: TuttiFruttiViewOptions;
	/** The audience's seat plays this round. */
	readonly audience: boolean;
}

/** The public view in each phase, with the parts that phase always has. */
export interface TuttiFruttiPhaseViews {
	readonly category_write: TuttiFruttiView;
	readonly category_draw: TuttiFruttiView & {
		readonly candidates: readonly TuttiFruttiCandidate[];
		readonly drawn: string;
	};
	readonly writing: TuttiFruttiView;
	readonly closing: TuttiFruttiView & { readonly bastaBy: string; readonly closingAt: number };
	/** Its `reviewIndex` is always one of the review's categories. */
	readonly review: TuttiFruttiView & { readonly review: readonly TuttiFruttiReviewCategory[] };
	readonly round_result: TuttiFruttiView & {
		readonly review: readonly TuttiFruttiReviewCategory[];
		readonly result: TuttiFruttiRoundResult;
	};
	/** Its `result` is null when the game ended before any round was scored. */
	readonly game_over: TuttiFruttiView & { readonly endReason: TuttiFruttiEndReason };
}

/** The running Tutti Frutti: its phase, and its public view as that phase has it. */
export type TuttiFruttiGame = {
	readonly [Phase in TuttiFruttiPhase]: {
		readonly phase: Phase;
		readonly view: TuttiFruttiPhaseViews[Phase];
	};
}[TuttiFruttiPhase];

const ids = arrayOf(string);
const flag = oneOf([true, false]);
const points = recordOf(number);

const category: Reader<TuttiFruttiCategory> = object((category) => ({
	id: category.required('id', string),
	name: category.required('name', string),
	...category.optional('hint', string),
	...category.optional('by', string),
}));

const candidate: Reader<TuttiFruttiCandidate> = object((candidate) => ({
	id: candidate.required('id', string),
	name: candidate.required('name', string),
}));

const group: Reader<TuttiFruttiGroup> = object((group) => ({
	id: group.required('id', number),
	text: group.required('text', string),
	authors: group.required('authors', ids),
	flag: group.required('flag', nullable(oneOf(['article']))),
	objectors: group.required('objectors', ids),
	valid: group.required('valid', nullable(flag)),
	points: group.required('points', nullable(number)),
	...group.optional('worth', number),
	...group.optional('against', number),
	...group.optional('need', nullable(number)),
	...group.optional('voided', flag),
}));

const wrongLetter: Reader<TuttiFruttiWrongLetter> = object((answer) => ({
	playerId: answer.required('playerId', string),
	text: answer.required('text', string),
}));

const reviewCategory: Reader<TuttiFruttiReviewCategory> = object((category) => ({
	id: category.required('id', string),
	name: category.required('name', string),
	groups: category.required('groups', arrayOf(group)),
	wrongLetter: category.required('wrongLetter', arrayOf(wrongLetter)),
	blocked: category.required('blocked', ids),
	empty: category.required('empty', ids),
	answered: category.required('answered', number),
	votable: category.required('votable', flag),
	resolved: category.required('resolved', flag),
}));

const highlight: Reader<TuttiFruttiHighlight> = object((highlight) => ({
	playerId: highlight.required('playerId', string),
	categoryId: highlight.required('categoryId', string),
	text: highlight.required('text', string),
	points: highlight.required('points', number),
}));

const roundResult: Reader<TuttiFruttiRoundResult> = object((result) => ({
	round: result.required('round', number),
	letter: result.required('letter', string),
	closedBy: result.required('closedBy', oneOf(TUTTI_FRUTTI_CLOSINGS)),
	bastaBy: result.required('bastaBy', nullable(string)),
	byCategory: result.required('byCategory', recordOf(points)),
	points: result.required('points', points),
	bastaPenalty: result.required('bastaPenalty', nullable(string)),
	highlights: result.required('highlights', arrayOf(highlight)),
}));

const viewOptions: Reader<TuttiFruttiViewOptions> = object((options) => ({
	bastaMode: options.required('bastaMode', oneOf(TUTTI_FRUTTI_BASTA_MODES)),
	bonus: options.required('bonus', flag),
	responsibleBasta: options.required('responsibleBasta', flag),
}));

const tuttiFruttiView: Reader<TuttiFruttiView> = object((view) => ({
	round: view.required('round', number),
	totalRounds: view.required('totalRounds', number),
	players: view.required('players', ids),
	scores: view.required('scores', points),
	unique: view.required('unique', points),
	letter: view.required('letter', string),
	categories: view.required('categories', arrayOf(category)),
	candidates: view.required('candidates', nullable(arrayOf(candidate))),
	drawn: view.required('drawn', nullable(string)),
	articles: view.required('articles', ids),
	inputOpensAt: view.required('inputOpensAt', number),
	writeEndsAt: view.required('writeEndsAt', number),
	bastaBy: view.required('bastaBy', nullable(string)),
	closingAt: view.required('closingAt', nullable(number)),
	closedBy: view.required('closedBy', nullable(oneOf(TUTTI_FRUTTI_CLOSINGS))),
	review: view.required('review', nullable(arrayOf(reviewCategory))),
	reviewIndex: view.required('reviewIndex', number),
	ready: view.required('ready', ids),
	result: view.required('result', nullable(roundResult)),
	winners: view.required('winners', ids),
	tiebreak: view.required('tiebreak', oneOf(TUTTI_FRUTTI_TIEBREAKS)),
	endReason: view.required('endReason', nullable(oneOf(TUTTI_FRUTTI_END_REASONS))),
	options: view.required('options', viewOptions),
	audience: view.required('audience', flag),
}));

type PhaseCheck<Phase extends TuttiFruttiPhase> = (
	view: TuttiFruttiView,
	at: string,
) => TuttiFruttiPhaseViews[Phase];

const PHASES: { readonly [Phase in TuttiFruttiPhase]: PhaseCheck<Phase> } = {
	category_write: (view) => view,
	category_draw: (view, at) => ({
		...view,
		candidates: filled(view.candidates, `${at}.candidates`, 'the candidates, in category_draw'),
		drawn: filled(view.drawn, `${at}.drawn`, 'the one drawn, in category_draw'),
	}),
	writing: (view) => view,
	closing: (view, at) => ({
		...view,
		bastaBy: filled(view.bastaBy, `${at}.bastaBy`, 'who called it, in closing'),
		closingAt: filled(view.closingAt, `${at}.closingAt`, 'when it closes, in closing'),
	}),
	review: (view, at) => {
		const review = filled(view.review, `${at}.review`, 'the review, in review');
		const index = view.reviewIndex;
		if (!Number.isInteger(index) || index < 0 || index >= review.length) {
			throw new ProtocolError(`${at}.reviewIndex`, 'a category of the review, in review');
		}
		return { ...view, review };
	},
	round_result: (view, at) => ({
		...view,
		review: filled(view.review, `${at}.review`, 'the review, in round_result'),
		result: filled(view.result, `${at}.result`, 'the result, in round_result'),
	}),
	game_over: (view, at) => ({
		...view,
		endReason: filled(view.endReason, `${at}.endReason`, 'why it ended, in game_over'),
	}),
};

/**
 * A view with a `rules` field is from the game's earlier rules for its review, which only a game
 * started before the server's update may still carry.
 */
function earlierRules(view: unknown): boolean {
	return (
		typeof view === 'object' && view !== null && Object.prototype.hasOwnProperty.call(view, 'rules')
	);
}

/**
 * Reads the running Tutti Frutti's phase and its public view, checked for that phase. Null for a
 * phase this app doesn't know, as a newer server's, or a view of the game's earlier rules, which
 * this app doesn't draw: no failure, and the room goes on. Throws a ProtocolError when the view is
 * off-shape for its phase.
 */
export function readTuttiFruttiGame(
	game: Pick<GameState, 'phase' | 'view'>,
): TuttiFruttiGame | null {
	if (!(TUTTI_FRUTTI_PHASES as readonly string[]).includes(game.phase)) return null;
	if (earlierRules(game.view)) return null;
	const phase = game.phase as TuttiFruttiPhase;
	const at = 'game.view';
	const check = PHASES[phase] as PhaseCheck<TuttiFruttiPhase>;
	return { phase, view: check(tuttiFruttiView(game.view, at), at) } as TuttiFruttiGame;
}
