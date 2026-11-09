// The Zapping's phases and its public view, the same for everyone in the room, checked for the
// phase it's in. During a round, the room's phase and the view's round in progress are another
// game's, kept as they came for that game's own readers.
import { GAME_OVER_PHASE } from './games';
import {
	arrayOf,
	filled,
	nullable,
	number,
	object,
	oneOf,
	present,
	ProtocolError,
	recordOf,
	string,
	type Reader,
} from './parse';
import type { GameState } from './roomView';

/**
 * The Zapping's own phases, as the room names them: the wheel's spin before each round, the
 * standings after it, and the match's podium after the last one, which has no standings. While a
 * round plays, the room's phase is that round's (`shuffleRoundPhase`).
 */
export const SHUFFLE_PHASES = ['spin', 'standings', GAME_OVER_PHASE] as const;

export type ShufflePhase = (typeof SHUFFLE_PHASES)[number];

/**
 * How a tie at the top was settled: none was, by the most rounds won, or the win is shared. Only on
 * the podium.
 */
export const SHUFFLE_TIEBREAKS = ['none', 'stage_wins', 'shared'] as const;

export type ShuffleTiebreak = (typeof SHUFFLE_TIEBREAKS)[number];

/** Why the match ended: its rounds were played, or too few players were left. */
export const SHUFFLE_END_REASONS = ['completed', 'not_enough_players'] as const;

export type ShuffleEndReason = (typeof SHUFFLE_END_REASONS)[number];

/** A round's room phase, `"<game>:<phase>"`, split in two. */
export interface ShuffleRoundPhase {
	/** The round's game id, kept a string so that a game this app doesn't know still reads. */
	readonly game: string;
	/** The round game's own phase, as that game names it on its own. */
	readonly phase: string;
}

/**
 * The round in progress: one short hand of another game, exactly as that game plays on its own.
 * Its phase, deadline and view are that game's, for its own screen and readers.
 */
export interface ShuffleRound extends ShuffleRoundPhase {
	/** When the round game's phase closes, on the server's clock, or null: the room's deadline. */
	readonly deadline: number | null;
	/** That game's public view, as it builds it on its own, unread: its own reader reads it. */
	readonly view: unknown;
}

/** A finished round, which a skipped round never is. */
export interface ShuffleRoundResult {
	/** The round's game id, kept a string so that a retired or newer game still reads. */
	readonly game: string;
	/**
	 * Each who played it, the match's players, those removed during it and the audience's seat when
	 * it played: their place, 1 for the first, a tie sharing one; or null when they scored nothing
	 * in it or didn't play it.
	 */
	readonly places: Readonly<Record<string, number | null>>;
	/** The match points each won in it, already doubled when it counted double. */
	readonly points: Readonly<Record<string, number>>;
	/** It counted double. */
	readonly double: boolean;
}

/**
 * The Zapping's public view, the same shape in every phase. Players are ids. The audience's seat
 * (`AUDIENCE_SEAT`) is never in `players`: it shows in `scores` once it played a round, in `wins`
 * once it won one, and in the history and the winners. A part a phase always has is checked there
 * (`ShufflePhaseViews`).
 */
export interface ShuffleView {
	/** The round being spun, played or scored, from 1. */
	readonly stage: number;
	/** Rounds in the match. */
	readonly stages: number;
	/** This round counts double: the last, when the match says so. It stays so on the podium. */
	readonly double: boolean;
	/**
	 * The games that can come up, in the wheel's order: the ones picked, or all of them. Kept as
	 * strings, so that a game this app doesn't know still reads.
	 */
	readonly pool: readonly string[];
	/**
	 * The match's players now, in the order they arrived. Those who arrived since the last spin
	 * watch until the next.
	 */
	readonly players: readonly string[];
	/** Everyone's match points: those who left too. */
	readonly scores: Readonly<Record<string, number>>;
	/** Everyone's rounds won, a shared first place included, which settle a tie at the top. */
	readonly wins: Readonly<Record<string, number>>;
	/** The game the wheel lands on, in `spin`. */
	readonly next: string | null;
	/** When the wheel last spun, on the server's clock in ms, kept as it was after the spin. */
	readonly spinAt: number;
	/** The game the host just skipped, in the `spin` that replaces it. */
	readonly skippedNow: string | null;
	/** The round in progress, during a round only. */
	readonly current: ShuffleRound | null;
	/** The finished rounds, oldest first. */
	readonly history: readonly ShuffleRoundResult[];
	/** Who won the match, once any tie is settled, on the podium. */
	readonly winners: readonly string[];
	/** On the podium. */
	readonly tiebreak: ShuffleTiebreak;
	/** On the podium. */
	readonly endReason: ShuffleEndReason | null;
}

/**
 * The public view in each phase, with the parts that phase always has. `round` is any round's room
 * phase, whatever its game and that game's own phase.
 */
export interface ShufflePhaseViews {
	readonly spin: ShuffleView & { readonly next: string; readonly current: null };
	/** Its round in progress is the game and the phase the room's phase names. */
	readonly round: ShuffleView & { readonly current: ShuffleRound };
	/** The last of its history is the round just played. */
	readonly standings: ShuffleView & {
		readonly current: null;
		readonly history: readonly [ShuffleRoundResult, ...ShuffleRoundResult[]];
	};
	/** Its history is empty when the match ended before any round finished. */
	readonly game_over: ShuffleView & {
		readonly current: null;
		readonly endReason: ShuffleEndReason;
	};
}

/**
 * The running Zapping: its phase, any round's as `round`, and its public view as that phase has
 * it.
 */
export type ShuffleGame = {
	readonly [Phase in keyof ShufflePhaseViews]: {
		readonly phase: Phase;
		readonly view: ShufflePhaseViews[Phase];
	};
}[keyof ShufflePhaseViews];

/**
 * Splits a round's room phase, `"<game>:<phase>"`, at its first colon, into the round's game and
 * that game's own phase. Null for any other phase, the Zapping's own included, or one with either
 * half empty.
 */
export function shuffleRoundPhase(phase: string): ShuffleRoundPhase | null {
	const colon = phase.indexOf(':');
	if (colon <= 0 || colon === phase.length - 1) return null;
	return { game: phase.slice(0, colon), phase: phase.slice(colon + 1) };
}

const ids = arrayOf(string);
const points = recordOf(number);
const flag = oneOf([true, false]);

const shuffleRound: Reader<ShuffleRound> = object((round) => ({
	game: round.required('game', string),
	phase: round.required('phase', string),
	deadline: round.required('deadline', nullable(number)),
	view: round.required('view', present),
}));

const roundResult: Reader<ShuffleRoundResult> = object((result) => ({
	game: result.required('game', string),
	places: result.required('places', recordOf(nullable(number))),
	points: result.required('points', points),
	double: result.required('double', flag),
}));

const shuffleView: Reader<ShuffleView> = object((view) => ({
	stage: view.required('stage', number),
	stages: view.required('stages', number),
	double: view.required('double', flag),
	pool: view.required('pool', ids),
	players: view.required('players', ids),
	scores: view.required('scores', points),
	wins: view.required('wins', points),
	next: view.required('next', nullable(string)),
	spinAt: view.required('spinAt', number),
	skippedNow: view.required('skippedNow', nullable(string)),
	current: view.required('current', nullable(shuffleRound)),
	history: view.required('history', arrayOf(roundResult)),
	winners: view.required('winners', ids),
	tiebreak: view.required('tiebreak', oneOf(SHUFFLE_TIEBREAKS)),
	endReason: view.required('endReason', nullable(oneOf(SHUFFLE_END_REASONS))),
}));

/** No round in progress: only in a round's phase is there one. */
function noRound(view: ShuffleView, at: string, phase: ShufflePhase): null {
	if (view.current !== null) throw new ProtocolError(`${at}.current`, `no round, in ${phase}`);
	return null;
}

/** The round in progress, the very game and phase the room's phase names. */
function roundOf(view: ShuffleView, at: string, named: ShuffleRoundPhase): ShuffleRound {
	const round = filled(view.current, `${at}.current`, 'the round in progress, in a round');
	if (round.game !== named.game) {
		throw new ProtocolError(`${at}.current.game`, 'the game the room’s phase names');
	}
	if (round.phase !== named.phase) {
		throw new ProtocolError(`${at}.current.phase`, 'the phase the room’s phase names');
	}
	return round;
}

type PhaseCheck<Phase extends ShufflePhase> = (
	view: ShuffleView,
	at: string,
) => ShufflePhaseViews[Phase];

const PHASES: { readonly [Phase in ShufflePhase]: PhaseCheck<Phase> } = {
	spin: (view, at) => ({
		...view,
		next: filled(view.next, `${at}.next`, 'the game the wheel lands on, in spin'),
		current: noRound(view, at, 'spin'),
	}),
	standings: (view, at) => {
		const [first, ...rest] = view.history;
		if (first === undefined) {
			throw new ProtocolError(`${at}.history`, 'the round just played, in standings');
		}
		return { ...view, current: noRound(view, at, 'standings'), history: [first, ...rest] };
	},
	game_over: (view, at) => ({
		...view,
		current: noRound(view, at, GAME_OVER_PHASE),
		endReason: filled(view.endReason, `${at}.endReason`, 'why it ended, in game_over'),
	}),
};

/**
 * Reads the running Zapping's phase and its public view, checked for that phase. A round's room
 * phase reads as `round`, whatever its game, one this app doesn't know included, and its round in
 * progress must be the game and the phase the room's phase names. Null for any other phase this
 * app doesn't know, as a newer server's, with no failure: the next phase it knows brings a view it
 * can draw. Throws a ProtocolError when the view is off-shape for its phase.
 */
export function readShuffleGame(game: Pick<GameState, 'phase' | 'view'>): ShuffleGame | null {
	const at = 'game.view';
	const named = shuffleRoundPhase(game.phase);
	if (named !== null) {
		const view = shuffleView(game.view, at);
		return { phase: 'round', view: { ...view, current: roundOf(view, at, named) } };
	}
	if (!(SHUFFLE_PHASES as readonly string[]).includes(game.phase)) return null;
	const phase = game.phase as ShufflePhase;
	const check = PHASES[phase] as PhaseCheck<ShufflePhase>;
	return { phase, view: check(shuffleView(game.view, at), at) } as ShuffleGame;
}
