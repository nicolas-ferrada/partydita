// 21's phases and its public view, the same for everyone in the room, checked for the phase it's
// in: each phase's screen draws from it. Only the duel's rules are read.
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
import { twentyOneCard, type TwentyOneCard } from './twentyOneCards';

/**
 * The phases, in the order a hand goes through them: it's played, then settled, and after the last
 * one, the podium. A hand dealt with a 21 of two cards in every seat goes straight to its result,
 * so `result` may follow `result`, with the next `hand`.
 */
export const TWENTY_ONE_PHASES = ['play', 'result', GAME_OVER_PHASE] as const;

export type TwentyOnePhase = (typeof TWENTY_ONE_PHASES)[number];

/** The duel's rules, the only ones this app draws. */
export const TWENTY_ONE_RULES = 'v2';

/**
 * How a seat's hand ended at its table: the closest to 21 without going over, or alone at the table
 * and not over; tied for the closest; not over, but not the closest; or over 21.
 */
export const TWENTY_ONE_OUTCOMES = ['win', 'push', 'lose', 'bust'] as const;

export type TwentyOneOutcome = (typeof TWENTY_ONE_OUTCOMES)[number];

/** How a tie on points at the top was settled: none was, the most hands won or tied, or it's shared. */
export const TWENTY_ONE_TIEBREAKS = ['none', 'hands_won', 'shared'] as const;

export type TwentyOneTiebreak = (typeof TWENTY_ONE_TIEBREAKS)[number];

/** Why the game ended: its hands were played, or too few players were left. */
export const TWENTY_ONE_END_REASONS = ['completed', 'not_enough_players'] as const;

export type TwentyOneEndReason = (typeof TWENTY_ONE_END_REASONS)[number];

/**
 * The pause from a result's start (`revealAt`) to the moment every hand turns face up, the same
 * moment for everyone, as the server's API documents it.
 */
export const TWENTY_ONE_TURN_MS = 600;

/**
 * When every hand turns face up, on the server's clock in ms: in `result`, `TWENTY_ONE_TURN_MS`
 * after it starts. During `play`, `revealAt` is still the last hand's.
 */
export function twentyOneTurnAt(view: { readonly revealAt: number }): number {
	return view.revealAt + TWENTY_ONE_TURN_MS;
}

/**
 * A seat's hand while it's played: only its first card shows. A 21 or a bust is its owner's until
 * the hand settles.
 */
export interface TwentyOneHiddenHand {
	readonly cards: readonly [TwentyOneCard];
	/** How many more cards it holds, face down: 1 after the deal, and one more per hit. */
	readonly hidden: number;
	/** It stood by choice. A 21 or a bust still reads false. */
	readonly done: boolean;
}

/** A seat's hand once it settled: every card face up. */
export interface TwentyOneShownHand {
	readonly cards: readonly TwentyOneCard[];
	readonly done: boolean;
}

export type TwentyOneHand = TwentyOneHiddenHand | TwentyOneShownHand;

/** How a seat's hand ended, and what it scored: nothing, or a point (two on a doubled hand). */
export interface TwentyOneSeatResult {
	readonly outcome: TwentyOneOutcome;
	readonly points: number;
}

/** The last hand that settled. */
export interface TwentyOneResult {
	/** Each seat dealt into it, a player who left since included. */
	readonly outcomes: Readonly<Record<string, TwentyOneSeatResult>>;
}

/** The game's options, as it runs with them. */
export interface TwentyOneViewOptions {
	readonly decideSec: number;
}

/**
 * 21's public view, the same shape in every phase, but for its hands. Players are ids, and the
 * audience's seat (`AUDIENCE_SEAT`) plays as one more once it's seated: in `players`, `scores`,
 * `wins`, `hands`, `tables`, the result and the winners. A player who leaves during `result` is
 * gone from `players` and `hands`, but may still be named in `tables` and the result until the
 * next deal. A part a phase always has is checked there (`TwentyOnePhaseViews`).
 */
export interface TwentyOneView<Hand extends TwentyOneHand = TwentyOneHand> {
	readonly rules: typeof TWENTY_ONE_RULES;
	/** The current hand, from 1; on the podium, the last one. */
	readonly hand: number;
	/** Hands in the game. */
	readonly totalHands: number;
	/** The seated players now, in the order they arrived. Never those who watch. */
	readonly players: readonly string[];
	/** Everyone's total points: those who left too. */
	readonly scores: Readonly<Record<string, number>>;
	/** Everyone's hands won or tied, which settle a tie on points; a doubled hand counts once. */
	readonly wins: Readonly<Record<string, number>>;
	/** Each seat dealt into the current hand. */
	readonly hands: Readonly<Record<string, Hand>>;
	/** This hand's tables: pairs, and one of three when the seats are odd. */
	readonly tables: readonly (readonly string[])[];
	/** When the current hand was dealt, on the server's clock in ms. */
	readonly dealtAt: number;
	/** When playing the current hand closes, on the server's clock in ms. */
	readonly playEndsAt: number;
	/**
	 * When the latest result started, on the server's clock in ms: 0 before the first, and the last
	 * hand's during `play`. Its hands turn face up at `twentyOneTurnAt`.
	 */
	readonly revealAt: number;
	/** The last hand that settled, in `result`, and on the podium unless a hand was being played. */
	readonly result: TwentyOneResult | null;
	/** Who won, once any tie is settled, on the podium. */
	readonly winners: readonly string[];
	/** On the podium. */
	readonly tiebreak: TwentyOneTiebreak;
	/** On the podium. */
	readonly endReason: TwentyOneEndReason | null;
	/** The current hand counts double: the last one, when the options say so. Never on the podium. */
	readonly double: boolean;
	readonly options: TwentyOneViewOptions;
}

/** The public view in each phase, with the parts that phase always has. */
export interface TwentyOnePhaseViews {
	readonly play: TwentyOneView<TwentyOneHiddenHand>;
	readonly result: TwentyOneView<TwentyOneShownHand> & { readonly result: TwentyOneResult };
	/** Its result is null when the game stopped while a hand was played, which never settled. */
	readonly game_over: TwentyOneView<TwentyOneShownHand> & {
		readonly endReason: TwentyOneEndReason;
	};
}

/** The running 21: its phase, and its public view as that phase has it. */
export type TwentyOneGame = {
	readonly [Phase in TwentyOnePhase]: {
		readonly phase: Phase;
		readonly view: TwentyOnePhaseViews[Phase];
	};
}[TwentyOnePhase];

const ids = arrayOf(string);
const flag = oneOf([true, false]);

/** Exactly one card: a hand's first, while it's played. */
const firstCard: Reader<readonly [TwentyOneCard]> = (value, at) => {
	if (!Array.isArray(value) || value.length !== 1) {
		throw new ProtocolError(at, 'exactly one card, in play');
	}
	return [twentyOneCard(value[0], `${at}[0]`)];
};

/** The cards face down in a hand while it's played: the deal's second, and one more per hit. */
const faceDown: Reader<number> = (value, at) => {
	const count = number(value, at);
	if (!Number.isInteger(count) || count < 1) {
		throw new ProtocolError(at, 'a whole number of cards, 1 or more');
	}
	return count;
};

const hiddenHand: Reader<TwentyOneHiddenHand> = object((hand) => ({
	cards: hand.required('cards', firstCard),
	hidden: hand.required('hidden', faceDown),
	done: hand.required('done', flag),
}));

const shownHand: Reader<TwentyOneShownHand> = object((hand) => ({
	cards: hand.required('cards', arrayOf(twentyOneCard)),
	done: hand.required('done', flag),
}));

const seatResult: Reader<TwentyOneSeatResult> = object((seat) => ({
	outcome: seat.required('outcome', oneOf(TWENTY_ONE_OUTCOMES)),
	points: seat.required('points', number),
}));

const twentyOneResult: Reader<TwentyOneResult> = object((result) => ({
	outcomes: result.required('outcomes', recordOf(seatResult)),
}));

const viewOptions: Reader<TwentyOneViewOptions> = object((options) => ({
	decideSec: options.required('decideSec', number),
}));

/** The view, its hands read as the phase has them. */
function twentyOneView<Hand extends TwentyOneHand>(
	hand: Reader<Hand>,
): Reader<TwentyOneView<Hand>> {
	return object((view) => ({
		rules: view.required('rules', oneOf([TWENTY_ONE_RULES])),
		hand: view.required('hand', number),
		totalHands: view.required('totalHands', number),
		players: view.required('players', ids),
		scores: view.required('scores', recordOf(number)),
		wins: view.required('wins', recordOf(number)),
		hands: view.required('hands', recordOf(hand)),
		tables: view.required('tables', arrayOf(ids)),
		dealtAt: view.required('dealtAt', number),
		playEndsAt: view.required('playEndsAt', number),
		revealAt: view.required('revealAt', number),
		result: view.required('result', nullable(twentyOneResult)),
		winners: view.required('winners', ids),
		tiebreak: view.required('tiebreak', oneOf(TWENTY_ONE_TIEBREAKS)),
		endReason: view.required('endReason', nullable(oneOf(TWENTY_ONE_END_REASONS))),
		double: view.required('double', flag),
		options: view.required('options', viewOptions),
	}));
}

const playView = twentyOneView(hiddenHand);
const shownView = twentyOneView(shownHand);

const PHASES: { readonly [Phase in TwentyOnePhase]: Reader<TwentyOnePhaseViews[Phase]> } = {
	play: playView,
	result: (value, at) => {
		const view = shownView(value, at);
		return { ...view, result: filled(view.result, `${at}.result`, 'the hand’s result, in result') };
	},
	game_over: (value, at) => {
		const view = shownView(value, at);
		return {
			...view,
			endReason: filled(view.endReason, `${at}.endReason`, 'why it ended, in game_over'),
		};
	},
};

/**
 * Whether a view is of other rules than the duel's, which this app doesn't draw: one with no
 * `rules`, or other `rules`. What isn't an object at all is left to the reader to refuse.
 */
function otherRules(view: unknown): boolean {
	if (typeof view !== 'object' || view === null || Array.isArray(view)) return false;
	return (view as { rules?: unknown }).rules !== TWENTY_ONE_RULES;
}

/**
 * Reads the running 21's phase and its public view, checked for that phase. Null for one this app
 * can't show, with no failure: a phase it doesn't know, as a newer server's, whose next phase it
 * knows brings a view it can draw; or a view of other rules than the duel's, which never does, so
 * the game waits for the lobby. Throws a ProtocolError when the view is off-shape for its phase.
 */
export function readTwentyOneGame(game: Pick<GameState, 'phase' | 'view'>): TwentyOneGame | null {
	if (!(TWENTY_ONE_PHASES as readonly string[]).includes(game.phase)) return null;
	if (otherRules(game.view)) return null;
	const phase = game.phase as TwentyOnePhase;
	const read = PHASES[phase] as Reader<TwentyOnePhaseViews[TwentyOnePhase]>;
	return { phase, view: read(game.view, 'game.view') } as TwentyOneGame;
}
