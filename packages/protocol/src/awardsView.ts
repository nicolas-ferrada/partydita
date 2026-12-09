// The night's awards' phases and their public view, the same for everyone in the room, checked for
// the phase it's in: each phase's screen draws from it.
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
 * The phases, in the order the ceremony goes through them: its title card, one award at a time,
 * and the night's table. There is no podium: the table ends it.
 */
export const AWARDS_PHASES = ['intro', 'award', 'table'] as const;

export type AwardsPhase = (typeof AWARDS_PHASES)[number];

/**
 * The awards' ids, in the order the server's API lists them, which is the ceremony's: the games'
 * awards, then the two that quote what someone wrote (`disputed`, `misread`), then the night's own,
 * the MVP always last. The list may grow: an award this app doesn't know is one more.
 */
export const AWARD_IDS = [
	'lucky',
	'kamikaze',
	'dealer_hates_you',
	'on_the_edge',
	'random_guess',
	'encyclopedia',
	'fastest',
	'framed',
	'detective',
	'liar',
	'judge',
	'trigger',
	'basta_burn',
	'unique',
	'voided',
	'telepath',
	'no_mercy',
	'softie',
	'crystal_clear',
	'called_it',
	'fearless',
	'hot_air',
	'popper',
	'odd_one_out',
	'hive_mind',
	'disputed',
	'misread',
	'all_rounder',
	'lantern',
	'mvp',
] as const;

export type AwardId = (typeof AWARD_IDS)[number];

/** An award, and who takes it. */
export interface Award {
	/** One of `AWARD_IDS`, kept a string so that a newer one still reads. */
	readonly id: string;
	/**
	 * The id of the game it's about, kept a string so that a newer game still reads; null for the
	 * night's own awards.
	 */
	readonly game: string | null;
	/**
	 * Who takes it, sharing it on a tie: players' ids, and the audience's seat (`AUDIENCE_SEAT`)
	 * for the night's own. They may have left: the view's `names` names them.
	 */
	readonly winners: readonly string[];
	/** The number behind it, which each award reads its own way. */
	readonly value: number;
	/** What was written, for an award that quotes it. */
	readonly text?: string;
	/** Where it was written, in the room's content language, for an award that quotes it. */
	readonly context?: string;
}

/** One player's night, on the night's table. */
export interface AwardsRow {
	/** A player's id, or the audience's seat. */
	readonly id: string;
	/** The games, and the Zapping's rounds, they played tonight. */
	readonly played: number;
	/** The night's points. */
	readonly points: number;
	/** Their first places tonight. */
	readonly wins: number;
	/** The ids of the awards they took in this ceremony. */
	readonly awards: readonly string[];
}

/**
 * The awards' public view, the same shape in every phase. Nothing in it is secret: an award shows
 * up only once it's on screen. A part a phase always has, or never has, is checked there
 * (`AwardsPhaseViews`).
 */
export interface AwardsView {
	/** When the night began, on the server's clock in ms: as the room opened, or at the last awards. */
	readonly since: number;
	/** The games, and the Zapping's rounds, played tonight. */
	readonly played: number;
	/** The award on screen, from 0; -1 on the title card, and `total` on the night's table. */
	readonly index: number;
	/** The awards in this ceremony, which may be none. */
	readonly total: number;
	readonly award: Award | null;
	/** When the award on screen showed, on the server's clock in ms; on the title card, its start. */
	readonly shownAt: number;
	/**
	 * When its winners show on every screen, on the server's clock in ms: until then, the drumroll.
	 * A screen that comes in later shows them at once.
	 */
	readonly revealAt: number;
	/**
	 * The name of everyone the ceremony may name, by id, those who left included. The audience's
	 * seat names itself: the screen says who it is.
	 */
	readonly names: Readonly<Record<string, string>>;
	/** Every award of this ceremony, in its order. */
	readonly awards: readonly Award[] | null;
	/** The night's table, in the server's order: by points, then wins, then games played. */
	readonly table: readonly AwardsRow[] | null;
	/** The award to feature, such as on an image to share, or null when none fits. */
	readonly highlight: string | null;
	/**
	 * The ceremony opened by itself as the night's final ended, rather than at the host's press. Left
	 * out by a ceremony from before the night had a final.
	 */
	readonly final?: boolean;
	/**
	 * The night's champion: the ids with the most night points, ties sharing, who may have left or be
	 * the audience's seat, or none where nobody scored. Only on the night's table, null before it, and
	 * left out by a ceremony from before the night had a champion.
	 */
	readonly champion?: readonly string[] | null;
}

/** The public view in each phase, with the parts that phase always has, and those it never has. */
export interface AwardsPhaseViews {
	readonly intro: AwardsView & {
		readonly award: null;
		readonly awards: null;
		readonly table: null;
		readonly highlight: null;
		readonly champion?: null;
	};
	/** Its index is one of the ceremony's awards. */
	readonly award: AwardsView & {
		readonly award: Award;
		readonly awards: null;
		readonly table: null;
		readonly highlight: null;
		readonly champion?: null;
	};
	readonly table: AwardsView & {
		readonly award: null;
		readonly awards: readonly Award[];
		readonly table: readonly AwardsRow[];
		readonly champion?: readonly string[];
	};
}

/** The running awards: their phase, and their public view as that phase has it. */
export type AwardsGame = {
	readonly [Phase in AwardsPhase]: {
		readonly phase: Phase;
		readonly view: AwardsPhaseViews[Phase];
	};
}[AwardsPhase];

const ids = arrayOf(string);

/** A part the phase never has: anything but null there is off-shape. */
function empty(value: unknown, at: string, expected: string): null {
	if (value !== null) throw new ProtocolError(at, expected);
	return null;
}

const award: Reader<Award> = object((fields) => ({
	id: fields.required('id', string),
	game: fields.required('game', nullable(string)),
	winners: fields.required('winners', ids),
	value: fields.required('value', number),
	...fields.optional('text', string),
	...fields.optional('context', string),
}));

const row: Reader<AwardsRow> = object((fields) => ({
	id: fields.required('id', string),
	played: fields.required('played', number),
	points: fields.required('points', number),
	wins: fields.required('wins', number),
	awards: fields.required('awards', ids),
}));

const awardsView: Reader<AwardsView> = object((view) => ({
	since: view.required('since', number),
	played: view.required('played', number),
	index: view.required('index', number),
	total: view.required('total', number),
	award: view.required('award', nullable(award)),
	shownAt: view.required('shownAt', number),
	revealAt: view.required('revealAt', number),
	names: view.required('names', recordOf(string)),
	awards: view.required('awards', nullable(arrayOf(award))),
	table: view.required('table', nullable(arrayOf(row))),
	highlight: view.required('highlight', nullable(string)),
	...view.optional('final', oneOf([true, false])),
	...view.optional('champion', nullable(ids)),
}));

/** The parts only the night's table has, which no other phase may carry. */
function noTable(view: AwardsView, at: string, phase: AwardsPhase) {
	return {
		awards: empty(view.awards, `${at}.awards`, `no list of awards, in ${phase}`),
		table: empty(view.table, `${at}.table`, `no table, in ${phase}`),
		highlight: empty(view.highlight, `${at}.highlight`, `nothing to feature, in ${phase}`),
	};
}

/**
 * The view without its champion, which each phase checks on its own, and the champion as that phase
 * has it: left out where the view leaves it out, as a ceremony from before the night had one.
 */
function apart<T>(
	{ champion, ...view }: AwardsView,
	check: (champion: readonly string[] | null) => T,
): Omit<AwardsView, 'champion'> & { readonly champion?: T } {
	return champion === undefined ? view : { ...view, champion: check(champion) };
}

type PhaseCheck<Phase extends AwardsPhase> = (
	view: AwardsView,
	at: string,
) => AwardsPhaseViews[Phase];

const PHASES: { readonly [Phase in AwardsPhase]: PhaseCheck<Phase> } = {
	intro: (view, at) => ({
		...apart(view, (champion) => empty(champion, `${at}.champion`, 'no champion, in intro')),
		award: empty(view.award, `${at}.award`, 'no award, in intro'),
		...noTable(view, at, 'intro'),
	}),
	award: (view, at) => {
		const { index, total } = view;
		if (!Number.isInteger(index) || index < 0 || index >= total) {
			throw new ProtocolError(`${at}.index`, 'one of the ceremony’s awards, in award');
		}
		return {
			...apart(view, (champion) => empty(champion, `${at}.champion`, 'no champion, in award')),
			award: filled(view.award, `${at}.award`, 'the award on screen, in award'),
			...noTable(view, at, 'award'),
		};
	},
	table: (view, at) => ({
		...apart(view, (champion) =>
			filled(champion, `${at}.champion`, 'the night’s champion, in table'),
		),
		award: empty(view.award, `${at}.award`, 'no award, in table'),
		awards: filled(view.awards, `${at}.awards`, 'every award, in table'),
		table: filled(view.table, `${at}.table`, 'the night’s table, in table'),
	}),
};

/**
 * Reads the running awards' phase and their public view, checked for that phase. Null for a phase
 * this app doesn't know, as a newer server's, with no failure: the next phase it knows brings a
 * view it can draw. Throws a ProtocolError when the view is off-shape for its phase.
 */
export function readAwardsGame(game: Pick<GameState, 'phase' | 'view'>): AwardsGame | null {
	if (!(AWARDS_PHASES as readonly string[]).includes(game.phase)) return null;
	const phase = game.phase as AwardsPhase;
	const at = 'game.view';
	const check = PHASES[phase] as PhaseCheck<AwardsPhase>;
	return { phase, view: check(awardsView(game.view, at), at) } as AwardsGame;
}
