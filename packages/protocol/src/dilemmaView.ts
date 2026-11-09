// Dilemma's phases and its public view, the same for everyone in the room, checked for the phase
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

/** The phases, in the order a dilemma goes through them: the pick, its reveal, and the podium. */
export const DILEMMA_PHASES = ['choose', 'reveal', GAME_OVER_PHASE] as const;

export type DilemmaPhase = (typeof DILEMMA_PHASES)[number];

/** Why the game ended: its dilemmas were played, or too few players were left. */
export const DILEMMA_END_REASONS = ['completed', 'not_enough_players'] as const;

export type DilemmaEndReason = (typeof DILEMMA_END_REASONS)[number];

/**
 * The categories' ids, the same in both content languages, in the order the server's API lists
 * them. Their names come in the views, in the room's content language. The list may grow: a
 * category this app doesn't know is one more, with its name.
 */
export const DILEMMA_CATEGORIES = [
	'games',
	'fiction',
	'internet',
	'moral',
	'spot',
	'brands',
	'powers',
	'food',
	'life',
	'absurd',
] as const;

export type DilemmaCategoryId = (typeof DILEMMA_CATEGORIES)[number];

/** One of a dilemma's two options, by its place: 0 for the first, 1 for the second. */
export type DilemmaSide = 0 | 1;

/** One value for each of a dilemma's two options, in their order. */
export type DilemmaPair<T> = readonly [T, T];

/** A dilemma, in the room's content language. */
export interface Dilemma {
	/** Its category's id, one of `DILEMMA_CATEGORIES`, kept a string so that a newer one still reads. */
	readonly cat: string;
	/** Its category's name. */
	readonly catName: string;
	/** Its two options, in the order everyone sees them, which every side in the views refers to. */
	readonly options: DilemmaPair<string>;
}

/**
 * What each seated player picked, and scored, for the dilemma just revealed. The audience's seat
 * counts as one pick in each part, as any player's.
 */
export interface DilemmaResult {
	/** Each player seated at the reveal: the side they picked, or null when they picked none. */
	readonly picks: Readonly<Record<string, DilemmaSide | null>>;
	/** What each of them scored with this dilemma. */
	readonly points: Readonly<Record<string, number>>;
	/** How many picked each option. */
	readonly counts: DilemmaPair<number>;
	/**
	 * Each option's share of the picks, in whole percent, adding up to 100, or 0 each when nobody
	 * picked. Draw the percentages from these, never from `counts`.
	 */
	readonly shares: DilemmaPair<number>;
	/** The option more players picked, or null on a tie, nobody picking included. */
	readonly majority: DilemmaSide | null;
}

/** A revealed dilemma, as the podium lists it. */
export interface DilemmaPast extends Dilemma {
	/** How many picked each option. */
	readonly counts: DilemmaPair<number>;
}

/** The game's options, as it runs with them. */
export interface DilemmaViewOptions {
	readonly pickSec: number;
}

/**
 * Dilemma's public view, the same shape in every phase. Players are ids, and the audience's seat
 * (`AUDIENCE_SEAT`) plays as one more once it's seated: in `players`, `scores`, `picked`, the
 * result and the winners. A part a phase always has is checked there (`DilemmaPhaseViews`).
 */
export interface DilemmaView {
	/** The current dilemma, from 0; on the podium, the last one played. */
	readonly index: number;
	/** Dilemmas in the game. */
	readonly total: number;
	/** The seated players now, in the order they arrived. */
	readonly players: readonly string[];
	/** Everyone's total points, updated at each reveal: those who left too. */
	readonly scores: Readonly<Record<string, number>>;
	/** The current dilemma; on the podium, the last one played. */
	readonly dilemma: Dilemma | null;
	/** When picking closes, on the server's clock in ms, kept as it was in later phases. */
	readonly closesAt: number;
	/** Who picked the current dilemma, never what. */
	readonly picked: readonly string[];
	/** In `reveal`, and on the podium when the last dilemma was revealed. */
	readonly result: DilemmaResult | null;
	/** Every revealed dilemma, in order, on the podium. */
	readonly history: readonly DilemmaPast[] | null;
	/** The top scorers, on the podium; none when nobody scored. */
	readonly winners: readonly string[];
	/** On the podium. */
	readonly endReason: DilemmaEndReason | null;
	readonly options: DilemmaViewOptions;
}

/** The public view in each phase, with the parts that phase always has. */
export interface DilemmaPhaseViews {
	readonly choose: DilemmaView & { readonly dilemma: Dilemma };
	readonly reveal: DilemmaView & { readonly dilemma: Dilemma; readonly result: DilemmaResult };
	/**
	 * Its result is null when the game stopped mid-dilemma, which is never revealed, and only the
	 * revealed ones are listed.
	 */
	readonly game_over: DilemmaView & {
		readonly history: readonly DilemmaPast[];
		readonly endReason: DilemmaEndReason;
	};
}

/** The running Dilemma: its phase, and its public view as that phase has it. */
export type DilemmaGame = {
	readonly [Phase in DilemmaPhase]: {
		readonly phase: Phase;
		readonly view: DilemmaPhaseViews[Phase];
	};
}[DilemmaPhase];

const ids = arrayOf(string);

/** One of a dilemma's two options' places: the number 0 or 1, and nothing else. */
export const dilemmaSide: Reader<DilemmaSide> = (value, at) => {
	if (value !== 0 && value !== 1) throw new ProtocolError(at, '0 or 1');
	return value;
};

/** Exactly two values, one for each option. */
function pair<T>(read: Reader<T>): Reader<DilemmaPair<T>> {
	return (value, at) => {
		if (!Array.isArray(value) || value.length !== 2) throw new ProtocolError(at, 'two values');
		return [read(value[0], `${at}[0]`), read(value[1], `${at}[1]`)];
	};
}

const options = pair(string);
const numbers = pair(number);

const dilemma: Reader<Dilemma> = object((fields) => ({
	cat: fields.required('cat', string),
	catName: fields.required('catName', string),
	options: fields.required('options', options),
}));

const pastDilemma: Reader<DilemmaPast> = object((past) => ({
	cat: past.required('cat', string),
	catName: past.required('catName', string),
	options: past.required('options', options),
	counts: past.required('counts', numbers),
}));

const dilemmaResult: Reader<DilemmaResult> = object((result) => ({
	picks: result.required('picks', recordOf(nullable(dilemmaSide))),
	points: result.required('points', recordOf(number)),
	counts: result.required('counts', numbers),
	shares: result.required('shares', numbers),
	majority: result.required('majority', nullable(dilemmaSide)),
}));

const viewOptions: Reader<DilemmaViewOptions> = object((options) => ({
	pickSec: options.required('pickSec', number),
}));

const dilemmaView: Reader<DilemmaView> = object((view) => ({
	index: view.required('index', number),
	total: view.required('total', number),
	players: view.required('players', ids),
	scores: view.required('scores', recordOf(number)),
	dilemma: view.required('dilemma', nullable(dilemma)),
	closesAt: view.required('closesAt', number),
	picked: view.required('picked', ids),
	result: view.required('result', nullable(dilemmaResult)),
	history: view.required('history', nullable(arrayOf(pastDilemma))),
	winners: view.required('winners', ids),
	endReason: view.required('endReason', nullable(oneOf(DILEMMA_END_REASONS))),
	options: view.required('options', viewOptions),
}));

type PhaseCheck<Phase extends DilemmaPhase> = (
	view: DilemmaView,
	at: string,
) => DilemmaPhaseViews[Phase];

const PHASES: { readonly [Phase in DilemmaPhase]: PhaseCheck<Phase> } = {
	choose: (view, at) => ({
		...view,
		dilemma: filled(view.dilemma, `${at}.dilemma`, 'the dilemma, in choose'),
	}),
	reveal: (view, at) => ({
		...view,
		dilemma: filled(view.dilemma, `${at}.dilemma`, 'the dilemma, in reveal'),
		result: filled(view.result, `${at}.result`, 'the result, in reveal'),
	}),
	game_over: (view, at) => ({
		...view,
		history: filled(view.history, `${at}.history`, 'the dilemmas played, in game_over'),
		endReason: filled(view.endReason, `${at}.endReason`, 'why it ended, in game_over'),
	}),
};

/**
 * Reads the running Dilemma's phase and its public view, checked for that phase. Null for a phase
 * this app doesn't know, as a newer server's, with no failure: the next phase it knows brings a
 * view it can draw. Throws a ProtocolError when the view is off-shape for its phase.
 */
export function readDilemmaGame(game: Pick<GameState, 'phase' | 'view'>): DilemmaGame | null {
	if (!(DILEMMA_PHASES as readonly string[]).includes(game.phase)) return null;
	const phase = game.phase as DilemmaPhase;
	const at = 'game.view';
	const check = PHASES[phase] as PhaseCheck<DilemmaPhase>;
	return { phase, view: check(dilemmaView(game.view, at), at) } as DilemmaGame;
}
