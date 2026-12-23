// ¡Cambio!'s phases and its public view, the same for everyone in the room, checked for the phase
// it's in. Each device plays the block on its own from the view's seed and schedule, on the server's
// clock, and the view says what the room decided of everyone's results.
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
 * The phases, in the order a block goes through them: the block that comes, with the last one's
 * result; the block played on every device; and the podium.
 */
export const CAMBIO_PHASES = ['ready', 'playing', GAME_OVER_PHASE] as const;

export type CambioPhase = (typeof CAMBIO_PHASES)[number];

/**
 * How the game is played: with 3 or more, each their own hearts, and the last one standing wins
 * (`last`); with 2, the pair's shared hearts and its record of the night (`duo`); and as a round of
 * the Zapping, at any table, one block with no hearts, which everyone plays whole (`zapping`).
 */
export const CAMBIO_MODES = ['last', 'duo', 'zapping'] as const;

export type CambioMode = (typeof CAMBIO_MODES)[number];

/** Why the game ended: it was played out, or too few people were left. */
export const CAMBIO_END_REASONS = ['completed', 'not_enough_players'] as const;

export type CambioEndReason = (typeof CAMBIO_END_REASONS)[number];

/**
 * The microgames the API's contract documents, by id. A block's list may name one this app doesn't
 * know, as a newer server's: that one can't be played here.
 */
export const CAMBIO_MICROGAMES = [
	'infla',
	'cuerda',
	'carril',
	'apila',
	'puente',
	'salto',
	'tronco',
] as const;

export type CambioMicrogame = (typeof CAMBIO_MICROGAMES)[number];

/** How hard a block is: its level, from 1 to 3. */
export type CambioLevel = 1 | 2 | 3;

/**
 * A player's verdict on one microgame of the block: 1 passed; 0 failed, by a miss before its goal,
 * or its goal not reached; null not yet.
 */
export type CambioVerdict = 1 | 0 | null;

/**
 * Each player's points in each of a block's microgames, by id and microgame: what they cleared past
 * its goal, whether they passed it or not, 0 for nothing past it, null not known.
 */
export type CambioExtras = Readonly<Record<string, readonly (number | null)[]>>;

/**
 * What the last block did, for its result: hearts lost by player, who fell in it, and each one's
 * points in its microgames (null where they had fallen already, or it wasn't played).
 */
export interface CambioLast {
	readonly block: number;
	readonly lost: Readonly<Record<string, number>>;
	readonly out: readonly string[];
	readonly extra: CambioExtras;
}

/**
 * ¡Cambio!'s public view, the same shape in every phase. Players are ids; the room's bots play as
 * any player, and the audience only watches.
 */
export interface CambioView {
	/** The rules' version the room plays: a device whose simulation is another must not play. */
	readonly sim: number;
	readonly mode: CambioMode;
	/** Everyone seated at the start, the eliminated too; one who leaves the room drops out. */
	readonly players: readonly string[];
	/** Hearts at the start: each one's, or the pair's; 0 in mode `zapping`, which has none. */
	readonly maxHearts: number;
	/** The block shown or played, from 1. An "¡Otra!" is a block too. */
	readonly block: number;
	/** 0, or which "¡Otra!" this block is: one microgame for those who fell together. */
	readonly otra: number;
	/** The game's seed, an unsigned 32-bit integer, which each microgame's seed comes from. */
	readonly seed: number;
	/** The block's microgames, in order, by id: kept strings, so that a newer one still reads. */
	readonly list: readonly string[];
	/** The number of the block's first microgame in the game, from 1. */
	readonly first: number;
	/** In tenths: 10 is ×1.0. The simulation takes it as it is. */
	readonly speed: number;
	readonly level: CambioLevel;
	/** Sudden death: any failure in this block eliminates, or ends the pair's hearts. */
	readonly sudden: boolean;
	/** When the block's first microgame's order starts, on the server's clock. */
	readonly startsAt: number;
	/** Who plays this block: everyone standing, or those tied in an "¡Otra!". */
	readonly in: readonly string[];
	/**
	 * Each player's hearts now, this block's failures included; 0 once out. Mode `last` only: 0 for
	 * everyone in mode `zapping`.
	 */
	readonly hearts: Readonly<Record<string, number>>;
	/** The pair's hearts now, in mode `duo`; null in the others. */
	readonly shared: number | null;
	/**
	 * This block's verdicts so far, by player in `in` and microgame. It may lag a moment behind the
	 * player's own private view, which comes first.
	 */
	readonly results: Readonly<Record<string, readonly CambioVerdict[]>>;
	/**
	 * This block's points so far, by player in `in` and microgame, each with its verdict in
	 * `results`. Its last microgame's come once the block closed: read those in `last.extra`.
	 */
	readonly extra: CambioExtras;
	/** Those out, by the number of the microgame they fell in. */
	readonly out: Readonly<Record<string, number>>;
	/** Microgames passed in the game, by player, the blocks over. */
	readonly passed: Readonly<Record<string, number>>;
	/** Points in the game, by player, the blocks over: what each cleared past the goals. */
	readonly points: Readonly<Record<string, number>>;
	/** Mode `duo`: the microgames both passed, the blocks over. 0 in mode `last`. */
	readonly together: number;
	/**
	 * Mode `duo`: the pair's score, the blocks over: `together` and both players' `points`. 0 in
	 * mode `last`.
	 */
	readonly pairScore: number;
	/** Mode `duo`: the pair's best score tonight before this game, or 0. 0 in mode `last`. */
	readonly record: number;
	/** On the podium, mode `duo`: `pairScore` beat `record`. */
	readonly newRecord: boolean;
	/** What the last block did, or null before the first one ends. */
	readonly last: CambioLast | null;
	/**
	 * On the podium (else empty): how far each player got, the number of the microgame they reached,
	 * times 1000, plus the points of those who fell, which order them among those who fell with them
	 * (`cambioReachedOf`); in mode `zapping`, the microgames passed, times 1000, plus the points.
	 * Those who left keep theirs.
	 */
	readonly scores: Readonly<Record<string, number>>;
	/** On the podium (else empty). */
	readonly winners: readonly string[];
	readonly endReason: CambioEndReason | null;
}

/** The public view in each phase, with the parts that phase always has. */
export interface CambioPhaseViews {
	readonly ready: CambioView;
	readonly playing: CambioView;
	readonly game_over: CambioView & { readonly endReason: CambioEndReason };
}

/** The running ¡Cambio!: its phase, and its public view as that phase has it. */
export type CambioGame = {
	readonly [Phase in CambioPhase]: {
		readonly phase: Phase;
		readonly view: CambioPhaseViews[Phase];
	};
}[CambioPhase];

/** A score's unit: how far a player got is its thousands, their points under them. */
const REACHED_UNIT = 1000;

/**
 * How far a player got, the number of the microgame they reached, from one of the game's scores, as
 * on its podium or as a profile's best of it: the score's thousands, as the API's contract reads
 * them.
 */
export const cambioReachedOf = (score: number): number => Math.floor(score / REACHED_UNIT);

const ids = arrayOf(string);

const level: Reader<CambioLevel> = (value, at) => {
	if (value !== 1 && value !== 2 && value !== 3) throw new ProtocolError(at, '1, 2 or 3');
	return value;
};

const verdict: Reader<CambioVerdict> = (value, at) => {
	if (value !== 1 && value !== 0 && value !== null) throw new ProtocolError(at, '1, 0 or null');
	return value;
};

const boolean = oneOf([true, false]);

const extras: Reader<CambioExtras> = recordOf(arrayOf(nullable(number)));

const last: Reader<CambioLast> = object((fields) => ({
	block: fields.required('block', number),
	lost: fields.required('lost', recordOf(number)),
	out: fields.required('out', ids),
	extra: fields.required('extra', extras),
}));

const cambioView: Reader<CambioView> = object((view) => ({
	sim: view.required('sim', number),
	mode: view.required('mode', oneOf(CAMBIO_MODES)),
	players: view.required('players', ids),
	maxHearts: view.required('maxHearts', number),
	block: view.required('block', number),
	otra: view.required('otra', number),
	seed: view.required('seed', number),
	list: view.required('list', ids),
	first: view.required('first', number),
	speed: view.required('speed', number),
	level: view.required('level', level),
	sudden: view.required('sudden', boolean),
	startsAt: view.required('startsAt', number),
	in: view.required('in', ids),
	hearts: view.required('hearts', recordOf(number)),
	shared: view.required('shared', nullable(number)),
	results: view.required('results', recordOf(arrayOf(verdict))),
	extra: view.required('extra', extras),
	out: view.required('out', recordOf(number)),
	passed: view.required('passed', recordOf(number)),
	points: view.required('points', recordOf(number)),
	together: view.required('together', number),
	pairScore: view.required('pairScore', number),
	record: view.required('record', number),
	newRecord: view.required('newRecord', boolean),
	last: view.required('last', nullable(last)),
	scores: view.required('scores', recordOf(number)),
	winners: view.required('winners', ids),
	endReason: view.required('endReason', nullable(oneOf(CAMBIO_END_REASONS))),
}));

type PhaseCheck<Phase extends CambioPhase> = (
	view: CambioView,
	at: string,
) => CambioPhaseViews[Phase];

const PHASES: { readonly [Phase in CambioPhase]: PhaseCheck<Phase> } = {
	ready: (view) => view,
	playing: (view) => view,
	game_over: (view, at) => ({
		...view,
		endReason: filled(view.endReason, `${at}.endReason`, 'why it ended, in game_over'),
	}),
};

/**
 * Reads the running ¡Cambio!'s phase and its public view, checked for that phase. Null for a phase
 * this app doesn't know, as a newer server's, with no failure. Throws a ProtocolError when the view
 * is off-shape for its phase.
 */
export function readCambioGame(game: Pick<GameState, 'phase' | 'view'>): CambioGame | null {
	if (!(CAMBIO_PHASES as readonly string[]).includes(game.phase)) return null;
	const phase = game.phase as CambioPhase;
	const at = 'game.view';
	const check = PHASES[phase] as PhaseCheck<CambioPhase>;
	return { phase, view: check(cambioView(game.view, at), at) } as CambioGame;
}
