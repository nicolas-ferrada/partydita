// Rate's phases and its public view, the same for everyone in the room, checked for the phase it's
// in: each phase's screen draws from it.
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
 * The phases, in the order a round goes through them: everyone writes a but, then each but is
 * guessed and revealed in turn, then the round's result; after the last round, the podium. A round
 * with no but to play goes from `writing` straight to its result.
 */
export const RATE_PHASES = [
	'writing',
	'rating',
	'reveal',
	'round_result',
	GAME_OVER_PHASE,
] as const;

export type RatePhase = (typeof RATE_PHASES)[number];

/** Why the game ended: its rounds were played, or too few players were left. */
export const RATE_END_REASONS = ['completed', 'not_enough_players'] as const;

export type RateEndReason = (typeof RATE_END_REASONS)[number];

/** The but on screen, never with its author or its number. */
export interface RateBut {
	/** Its place in the round's play, the same as the view's `index`. */
	readonly id: number;
	/** As the server cleaned it, without a leading "but", "pero" or ellipsis. */
	readonly text: string;
}

/** A revealed but. */
export interface RatedBut extends RateBut {
	/** Who wrote it. */
	readonly by: string;
	/** Its author's secret number, in the guess's range (`RATE_GUESS`). */
	readonly target: number;
	/** Each guesser's number, the audience's seat too when it guessed. */
	readonly guesses: Readonly<Record<string, number>>;
	/** The guesses' average, to one decimal, or null when nobody guessed. */
	readonly average: number | null;
	/** How far the guesses were from its number, on average, to one decimal, or null. */
	readonly miss: number | null;
	/** What each guesser scored for it. */
	readonly points: Readonly<Record<string, number>>;
	/** What its author scored for it. */
	readonly writer: number;
}

/** A round's points and highlights. */
export interface RateRoundResult {
	readonly round: number;
	/** Each seated player's points this round, from guessing and writing, 0 included. */
	readonly points: Readonly<Record<string, number>>;
	/** The ids of the round's clearest buts, which may be none, or several on a tie. */
	readonly clear: readonly number[];
	/** The id of the but the table missed most, or null when none was missed by enough. */
	readonly missed: number | null;
}

/** The game's options, as it runs with them. */
export interface RateViewOptions {
	readonly writeSec: number;
	readonly rateSec: number;
}

/**
 * Rate's public view, the same shape in every phase. Players are ids, and the audience's seat
 * (`AUDIENCE_SEAT`) guesses as one more once it's seated: in `players`, `scores`, `raters`, the
 * revealed buts, the result and the winners, never in `guessers` or `guessed`. A part a phase always
 * has is checked there (`RatePhaseViews`).
 */
export interface RateView {
	/** From 1. */
	readonly round: number;
	readonly totalRounds: number;
	/** The seated players, in the order they arrived. */
	readonly players: readonly string[];
	/** Everyone's total points: those who left too. */
	readonly scores: Readonly<Record<string, number>>;
	/** Who the round is about, in the room's content language. */
	readonly subject: string;
	/** The round's whole line, in the room's content language. */
	readonly prompt: string;
	/** When the writing's time runs out, on the server's clock, which its timer shows. */
	readonly writeEndsAt: number;
	/** Who sent a but, in `writing`, and who is done, in `round_result`. */
	readonly ready: readonly string[];
	/** The but on screen, from 0, or the round's last one after its last reveal. */
	readonly index: number;
	/** The round's buts, once the writing closed. */
	readonly total: number;
	/** In `rating` and `reveal`. */
	readonly current: RateBut | null;
	/**
	 * Who guessed the but on screen, never what, in `rating`: those who stepped away too, whose
	 * guess still counts. For faces, never for the count.
	 */
	readonly raters: readonly string[];
	/**
	 * How many may guess the but on screen now, in `rating`, as the server counts them to reveal it:
	 * those here, never its author or the audience's seat. It changes as people come and go.
	 */
	readonly guessers: number;
	/** How many of the `guessers` guessed the but on screen, in `rating`. */
	readonly guessed: number;
	/** The round's buts revealed so far, in play order. */
	readonly rated: readonly RatedBut[];
	/** In `round_result`, and the last round's on the podium. */
	readonly result: RateRoundResult | null;
	/** The top scorers still seated, on the podium; none when nobody scored. */
	readonly winners: readonly string[];
	/** On the podium. */
	readonly endReason: RateEndReason | null;
	readonly options: RateViewOptions;
}

/** The public view in each phase, with the parts that phase always has. */
export interface RatePhaseViews {
	readonly writing: RateView;
	/** Its `index` is always one of the round's buts, the one on screen. */
	readonly rating: RateView & { readonly current: RateBut };
	/** The last of `rated` is the but on screen. */
	readonly reveal: RateView & { readonly current: RateBut };
	readonly round_result: RateView & { readonly result: RateRoundResult };
	/** Its `result` is null when the game ended before any round finished. */
	readonly game_over: RateView & { readonly endReason: RateEndReason };
}

/** The running Rate: its phase, and its public view as that phase has it. */
export type RateGame = {
	readonly [Phase in RatePhase]: {
		readonly phase: Phase;
		readonly view: RatePhaseViews[Phase];
	};
}[RatePhase];

const ids = arrayOf(string);
const points = recordOf(number);

const rateBut: Reader<RateBut> = object((but) => ({
	id: but.required('id', number),
	text: but.required('text', string),
}));

const ratedBut: Reader<RatedBut> = object((but) => ({
	id: but.required('id', number),
	text: but.required('text', string),
	by: but.required('by', string),
	target: but.required('target', number),
	guesses: but.required('guesses', points),
	average: but.required('average', nullable(number)),
	miss: but.required('miss', nullable(number)),
	points: but.required('points', points),
	writer: but.required('writer', number),
}));

const roundResult: Reader<RateRoundResult> = object((result) => ({
	round: result.required('round', number),
	points: result.required('points', points),
	clear: result.required('clear', arrayOf(number)),
	missed: result.required('missed', nullable(number)),
}));

const viewOptions: Reader<RateViewOptions> = object((options) => ({
	writeSec: options.required('writeSec', number),
	rateSec: options.required('rateSec', number),
}));

const rateView: Reader<RateView> = object((view) => ({
	round: view.required('round', number),
	totalRounds: view.required('totalRounds', number),
	players: view.required('players', ids),
	scores: view.required('scores', points),
	subject: view.required('subject', string),
	prompt: view.required('prompt', string),
	writeEndsAt: view.required('writeEndsAt', number),
	ready: view.required('ready', ids),
	index: view.required('index', number),
	total: view.required('total', number),
	current: view.required('current', nullable(rateBut)),
	raters: view.required('raters', ids),
	guessers: view.required('guessers', number),
	guessed: view.required('guessed', number),
	rated: view.required('rated', arrayOf(ratedBut)),
	result: view.required('result', nullable(roundResult)),
	winners: view.required('winners', ids),
	endReason: view.required('endReason', nullable(oneOf(RATE_END_REASONS))),
	options: view.required('options', viewOptions),
}));

/** The but on screen, in `rating` and `reveal`: one of the round's, at the view's `index`. */
function butOnScreen(view: RateView, at: string, phase: RatePhase): RateBut {
	const current = filled(view.current, `${at}.current`, `the but on screen, in ${phase}`);
	const { index, total } = view;
	if (!Number.isInteger(index) || index < 0 || index >= total) {
		throw new ProtocolError(`${at}.index`, `one of the round’s buts, in ${phase}`);
	}
	if (current.id !== index) {
		throw new ProtocolError(`${at}.current.id`, `the index on screen, in ${phase}`);
	}
	return current;
}

type PhaseCheck<Phase extends RatePhase> = (view: RateView, at: string) => RatePhaseViews[Phase];

const PHASES: { readonly [Phase in RatePhase]: PhaseCheck<Phase> } = {
	writing: (view) => view,
	rating: (view, at) => ({ ...view, current: butOnScreen(view, at, 'rating') }),
	reveal: (view, at) => {
		const current = butOnScreen(view, at, 'reveal');
		if (view.rated[view.rated.length - 1]?.id !== current.id) {
			throw new ProtocolError(`${at}.rated`, 'the but on screen last, in reveal');
		}
		return { ...view, current };
	},
	round_result: (view, at) => ({
		...view,
		result: filled(view.result, `${at}.result`, 'the round’s result, in round_result'),
	}),
	game_over: (view, at) => ({
		...view,
		endReason: filled(view.endReason, `${at}.endReason`, 'why it ended, in game_over'),
	}),
};

/**
 * Reads the running Rate's phase and its public view, checked for that phase. Null for a phase
 * this app doesn't know, as a newer server's, with no failure: the next phase it knows brings a
 * view it can draw. Throws a ProtocolError when the view is off-shape for its phase.
 */
export function readRateGame(game: Pick<GameState, 'phase' | 'view'>): RateGame | null {
	if (!(RATE_PHASES as readonly string[]).includes(game.phase)) return null;
	const phase = game.phase as RatePhase;
	const at = 'game.view';
	const check = PHASES[phase] as PhaseCheck<RatePhase>;
	return { phase, view: check(rateView(game.view, at), at) } as RateGame;
}
