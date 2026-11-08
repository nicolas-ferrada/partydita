// The Impostor's phases and its public view, the same for everyone in the room, checked for the
// phase it's in: each phase's screen draws from it.
import { GAME_OVER_PHASE } from './games';
import { HIDE_WORD_MODES, type HideWordMode } from './impostorOptions';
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
 * The phases, in the order a round goes through them. `discussion` only when the options have one,
 * `vote` again for a runoff, and `impostor_guess` only when the impostor is caught.
 */
export const IMPOSTOR_PHASES = [
	'role_reveal',
	'clues',
	'discussion',
	'vote',
	'vote_result',
	'impostor_guess',
	'round_result',
	GAME_OVER_PHASE,
] as const;

export type ImpostorPhase = (typeof IMPOSTOR_PHASES)[number];

/** A round's category, named in the room's content language. */
export interface ImpostorCategory {
	readonly id: string;
	readonly name: string;
	readonly emoji: string;
}

/** Why a turn gave no clue: its time ran out, the host skipped it, or the player was away or left. */
export const CLUE_MISSES = ['timeout', 'host', 'away'] as const;

export type ClueMiss = (typeof CLUE_MISSES)[number];

export interface ImpostorClue {
	readonly by: string;
	/** From 1. */
	readonly lap: number;
	/** The turn in the round, from 0. */
	readonly turn: number;
	/** Null when no clue was given. */
	readonly text: string | null;
	readonly missed?: ClueMiss;
}

/** A closed ballot. */
export interface ImpostorReveal {
	readonly runoff: boolean;
	/** Whom each voted for, by voter: only those who voted, the audience's seat included. */
	readonly votes: Readonly<Record<string, string>>;
	/** How many votes each got. */
	readonly tally: Readonly<Record<string, number>>;
	/** The one most voted, or null on a tie or with no votes. */
	readonly accusedId: string | null;
	/** The tied leaders, or none. */
	readonly tiedIds: readonly string[];
	/** Null when nobody was accused. */
	readonly accusedIsImpostor: boolean | null;
}

/** The caught impostor's last chance: the word, among the category's. */
export interface ImpostorGuess {
	readonly impostorId: string;
	/** Shuffled, the right one unmarked. A pick is an index into it. */
	readonly options: readonly string[];
	readonly attemptsLeft: number;
	/** The indexes already tried, each a wrong one. */
	readonly tried: readonly number[];
}

/**
 * How a round ended: the impostor escaped (an innocent accused, a tie in the runoff, or no votes),
 * was caught and guessed the word, was caught and didn't, or the round was cut short.
 */
export const IMPOSTOR_OUTCOMES = ['escaped', 'caught_guessed', 'caught', 'aborted'] as const;

export type ImpostorOutcome = (typeof IMPOSTOR_OUTCOMES)[number];

/** Why a round was cut short, with no points: the impostor left, or too few players remain. */
export const IMPOSTOR_ABORT_REASONS = ['impostor_left', 'not_enough_players'] as const;

export type ImpostorAbortReason = (typeof IMPOSTOR_ABORT_REASONS)[number];

export interface ImpostorRoundResult {
	/** The secret word, as the round's region writes it. */
	readonly word: string;
	readonly impostorId: string;
	readonly outcome: ImpostorOutcome;
	/** The points earned this round, by id: only those who scored. */
	readonly points: Readonly<Record<string, number>>;
	/** Only when the round was cut short. */
	readonly reason?: ImpostorAbortReason;
	/** The caught impostor's last wrong pick, when they picked one. */
	readonly guess?: string;
	/** The word the audience's seat guessed, when it did. */
	readonly audienceGuess?: string;
}

/** A finished round, as the game remembers it. */
export interface ImpostorPastRound {
	readonly round: number;
	readonly word: string;
	readonly impostorId: string;
	readonly outcome: ImpostorOutcome;
}

/** Why the game ended: its rounds were played, or too few players were left. */
export const IMPOSTOR_END_REASONS = ['completed', 'not_enough_players'] as const;

export type ImpostorEndReason = (typeof IMPOSTOR_END_REASONS)[number];

/** The options a screen needs while the game runs. */
export interface ImpostorViewOptions {
	readonly hideWord: HideWordMode;
	/** As `totalRounds`. */
	readonly rounds: number;
	/** The region in effect this round, or `NEUTRAL_REGION`. */
	readonly region: string;
	/** What every timer of the game is multiplied by. */
	readonly timeScale: number;
}

/**
 * The Impostor's public view, the same shape in every phase. Players are ids, and the audience's
 * seat (`AUDIENCE_SEAT`) shows in the scores, the ballots, the results and the winners, never in
 * `players`, `order` or `candidates`. A part a phase always has is checked there
 * (`ImpostorPhaseViews`).
 */
export interface ImpostorView {
	/** From 1. */
	readonly round: number;
	/** With the auto option already resolved. */
	readonly totalRounds: number;
	/** The seated players, in the order they arrived in the room. */
	readonly players: readonly string[];
	/** Everyone's total points: those who left too, and the audience's seat once it's seated. */
	readonly scores: Readonly<Record<string, number>>;
	/** This round's, which the impostor knows too. */
	readonly category: ImpostorCategory;
	/** This round's clue turns, in order. */
	readonly order: readonly string[];
	/** This round's laps of clues. */
	readonly laps: number;
	/** The turn in the round, from 0. Read it only in `clues`. */
	readonly turn: number;
	/** The turn's lap, from 1. Read it only in `clues`. */
	readonly lap: number;
	/** Whose turn it is, in `clues`. */
	readonly currentTurn: string | null;
	/** This round's clues so far, in turn order. */
	readonly clues: readonly ImpostorClue[];
	/** Who has seen their role this round. */
	readonly acks: readonly string[];
	/** Who is ready to vote, in `discussion`. */
	readonly ready: readonly string[];
	/** Who points at whom, by who points, until the round ends. */
	readonly suspicions: Readonly<Record<string, string>>;
	/** Who has voted, never for whom, in `vote`. */
	readonly voted: readonly string[];
	/** This round's current or last vote is a runoff. */
	readonly runoff: boolean;
	/** The runoff's candidates, the tied, or null with no runoff this round. */
	readonly candidates: readonly string[] | null;
	/** The last closed ballot: in `vote_result`, `impostor_guess`, `round_result` and a runoff. */
	readonly reveal: ImpostorReveal | null;
	/** In `impostor_guess`. */
	readonly guess: ImpostorGuess | null;
	/** This round's result, in `round_result`, and the last round's, in `game_over`. */
	readonly result: ImpostorRoundResult | null;
	/** Every finished round. */
	readonly history: readonly ImpostorPastRound[];
	/** Everyone tied at the top, in `game_over`. */
	readonly winners: readonly string[];
	/** In `game_over`. */
	readonly endReason: ImpostorEndReason | null;
	readonly options: ImpostorViewOptions;
}

/** A vote: the first ballot, or a runoff among the tied, with the first ballot revealed. */
export type ImpostorVoteView = ImpostorView &
	(
		| { readonly runoff: false }
		| {
				readonly runoff: true;
				readonly candidates: readonly string[];
				readonly reveal: ImpostorReveal;
		  }
	);

/** The public view in each phase, with the parts that phase always has. */
export interface ImpostorPhaseViews {
	readonly role_reveal: ImpostorView;
	readonly clues: ImpostorView & { readonly currentTurn: string };
	readonly discussion: ImpostorView;
	readonly vote: ImpostorVoteView;
	readonly vote_result: ImpostorView & { readonly reveal: ImpostorReveal };
	readonly impostor_guess: ImpostorView & {
		readonly reveal: ImpostorReveal;
		readonly guess: ImpostorGuess;
	};
	/** Its ballot is there unless the round was cut short before the vote. */
	readonly round_result: ImpostorView & { readonly result: ImpostorRoundResult };
	readonly game_over: ImpostorView & {
		readonly result: ImpostorRoundResult;
		readonly endReason: ImpostorEndReason;
	};
}

/** The running Impostor: its phase, and its public view as that phase has it. */
export type ImpostorGame = {
	readonly [Phase in ImpostorPhase]: {
		readonly phase: Phase;
		readonly view: ImpostorPhaseViews[Phase];
	};
}[ImpostorPhase];

const ids = arrayOf(string);

export const impostorCategory: Reader<ImpostorCategory> = object((category) => ({
	id: category.required('id', string),
	name: category.required('name', string),
	emoji: category.required('emoji', string),
}));

export const impostorClue: Reader<ImpostorClue> = object((clue) => ({
	by: clue.required('by', string),
	lap: clue.required('lap', number),
	turn: clue.required('turn', number),
	text: clue.required('text', nullable(string)),
	...clue.optional('missed', oneOf(CLUE_MISSES)),
}));

export const impostorReveal: Reader<ImpostorReveal> = object((reveal) => ({
	runoff: reveal.required('runoff', oneOf([true, false])),
	votes: reveal.required('votes', recordOf(string)),
	tally: reveal.required('tally', recordOf(number)),
	accusedId: reveal.required('accusedId', nullable(string)),
	tiedIds: reveal.required('tiedIds', ids),
	accusedIsImpostor: reveal.required('accusedIsImpostor', nullable(oneOf([true, false]))),
}));

const guess: Reader<ImpostorGuess> = object((guess) => ({
	impostorId: guess.required('impostorId', string),
	options: guess.required('options', ids),
	attemptsLeft: guess.required('attemptsLeft', number),
	tried: guess.required('tried', arrayOf(number)),
}));

const roundResult: Reader<ImpostorRoundResult> = object((result) => ({
	word: result.required('word', string),
	impostorId: result.required('impostorId', string),
	outcome: result.required('outcome', oneOf(IMPOSTOR_OUTCOMES)),
	points: result.required('points', recordOf(number)),
	...result.optional('reason', oneOf(IMPOSTOR_ABORT_REASONS)),
	...result.optional('guess', string),
	...result.optional('audienceGuess', string),
}));

const pastRound: Reader<ImpostorPastRound> = object((round) => ({
	round: round.required('round', number),
	word: round.required('word', string),
	impostorId: round.required('impostorId', string),
	outcome: round.required('outcome', oneOf(IMPOSTOR_OUTCOMES)),
}));

const viewOptions: Reader<ImpostorViewOptions> = object((options) => ({
	hideWord: options.required('hideWord', oneOf(HIDE_WORD_MODES)),
	rounds: options.required('rounds', number),
	region: options.required('region', string),
	timeScale: options.required('timeScale', number),
}));

const impostorView: Reader<ImpostorView> = object((view) => ({
	round: view.required('round', number),
	totalRounds: view.required('totalRounds', number),
	players: view.required('players', ids),
	scores: view.required('scores', recordOf(number)),
	category: view.required('category', impostorCategory),
	order: view.required('order', ids),
	laps: view.required('laps', number),
	turn: view.required('turn', number),
	lap: view.required('lap', number),
	currentTurn: view.required('currentTurn', nullable(string)),
	clues: view.required('clues', arrayOf(impostorClue)),
	acks: view.required('acks', ids),
	ready: view.required('ready', ids),
	suspicions: view.required('suspicions', recordOf(string)),
	voted: view.required('voted', ids),
	runoff: view.required('runoff', oneOf([true, false])),
	candidates: view.required('candidates', nullable(ids)),
	reveal: view.required('reveal', nullable(impostorReveal)),
	guess: view.required('guess', nullable(guess)),
	result: view.required('result', nullable(roundResult)),
	history: view.required('history', arrayOf(pastRound)),
	winners: view.required('winners', ids),
	endReason: view.required('endReason', nullable(oneOf(IMPOSTOR_END_REASONS))),
	options: view.required('options', viewOptions),
}));

/** A part the phase always has: null there is off-shape. */
function filled<T>(value: T | null, at: string, expected: string): T {
	if (value === null) throw new ProtocolError(at, expected);
	return value;
}

type PhaseCheck<Phase extends ImpostorPhase> = (
	view: ImpostorView,
	at: string,
) => ImpostorPhaseViews[Phase];

const PHASES: { readonly [Phase in ImpostorPhase]: PhaseCheck<Phase> } = {
	role_reveal: (view) => view,
	clues: (view, at) => ({
		...view,
		currentTurn: filled(view.currentTurn, `${at}.currentTurn`, 'whose turn it is, in clues'),
	}),
	discussion: (view) => view,
	vote: (view, at) =>
		view.runoff
			? {
					...view,
					runoff: true,
					candidates: filled(view.candidates, `${at}.candidates`, 'the candidates, in a runoff'),
					reveal: filled(view.reveal, `${at}.reveal`, 'the first ballot, in a runoff'),
				}
			: { ...view, runoff: false },
	vote_result: (view, at) => ({
		...view,
		reveal: filled(view.reveal, `${at}.reveal`, 'the ballot, in vote_result'),
	}),
	impostor_guess: (view, at) => ({
		...view,
		reveal: filled(view.reveal, `${at}.reveal`, 'the ballot, in impostor_guess'),
		guess: filled(view.guess, `${at}.guess`, 'the guess, in impostor_guess'),
	}),
	round_result: (view, at) => ({
		...view,
		result: filled(view.result, `${at}.result`, 'the result, in round_result'),
	}),
	game_over: (view, at) => ({
		...view,
		result: filled(view.result, `${at}.result`, 'the last round’s result, in game_over'),
		endReason: filled(view.endReason, `${at}.endReason`, 'why it ended, in game_over'),
	}),
};

/**
 * Reads the running Impostor's phase and its public view, checked for that phase. Null for a phase
 * this app doesn't know, as a newer server's: no failure, and the next phase it knows brings a view
 * it can draw. Throws a ProtocolError when the view is off-shape for its phase.
 */
export function readImpostorGame(game: Pick<GameState, 'phase' | 'view'>): ImpostorGame | null {
	if (!(IMPOSTOR_PHASES as readonly string[]).includes(game.phase)) return null;
	const phase = game.phase as ImpostorPhase;
	const at = 'game.view';
	const check = PHASES[phase] as PhaseCheck<ImpostorPhase>;
	return { phase, view: check(impostorView(game.view, at), at) } as ImpostorGame;
}
