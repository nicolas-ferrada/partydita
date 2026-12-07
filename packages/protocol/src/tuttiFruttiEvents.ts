// What happened in the running Tutti Frutti, for a screen to animate or announce. Its events come in
// the room's list, next to the room's own; the view is the truth, and a screen draws from it.
import { arrayOf, nullable, number, object, oneOf, recordOf, string, type Reader } from './parse';
import type { RoomEvent } from './roomEvents';
import {
	TUTTI_FRUTTI_CLOSINGS,
	TUTTI_FRUTTI_END_REASONS,
	TUTTI_FRUTTI_TIEBREAKS,
	type TuttiFruttiClosing,
	type TuttiFruttiEndReason,
	type TuttiFruttiTiebreak,
} from './tuttiFruttiView';

type Scores = Readonly<Record<string, number>>;

/** Each of Tutti Frutti's events, by type, with its data. */
export interface TuttiFruttiEventData {
	/** The game starts with the players writing their categories. It carries nothing. */
	readonly category_write_started: Readonly<Record<string, never>>;
	/**
	 * Someone is done, and not everyone is yet. `total` counts the seated players online, and in
	 * the review and the result, only people, never bots.
	 */
	readonly ready_progress: {
		readonly phase: 'category_write' | 'review' | 'round_result';
		readonly ready: number;
		readonly total: number;
	};
	/** The draw among the players' categories starts, with this many. */
	readonly category_draw_started: { readonly candidates: number };
	/**
	 * Right before round 1, in `players` mode, and with `changeEachRound` before every round: how
	 * many categories the players wrote, how many of those the round plays, and how many came from
	 * the deck. Never their names.
	 */
	readonly categories_set: {
		readonly written: number;
		readonly played: number;
		readonly fromDeck: number;
	};
	/** A round starts, with `writing`: its categories' ids, and when the writing's time runs out. */
	readonly round_started: {
		readonly round: number;
		readonly letter: string;
		readonly categories: readonly string[];
		readonly writeEndsAt: number;
	};
	/** Someone called ¡Basta!, and `closing` starts: lock the fields and send the whole sheet. */
	readonly basta_called: {
		readonly round: number;
		readonly by: string;
		readonly closingAt: number;
	};
	/** The writing closed and its answers were grouped. A step of the review, or the result, follows. */
	readonly review_started: { readonly round: number; readonly closedBy: TuttiFruttiClosing };
	/** A category's step of the review opens: `index` is the new `reviewIndex`. */
	readonly review_step: { readonly round: number; readonly index: number };
	/** A group's objectors changed: `objectors` is its whole list now. */
	readonly objection_changed: {
		readonly round: number;
		readonly index: number;
		readonly group: number;
		readonly objectors: readonly string[];
	};
	/** The round was scored, and `round_result` starts: its points, and the totals. */
	readonly round_ended: {
		readonly round: number;
		readonly points: Scores;
		readonly scores: Scores;
		readonly bastaPenalty: string | null;
	};
	/** The podium starts (`game_over`). */
	readonly game_over: {
		readonly scores: Scores;
		readonly winners: readonly string[];
		readonly tiebreak: TuttiFruttiTiebreak;
		readonly reason: TuttiFruttiEndReason;
	};
}

export type TuttiFruttiEventType = keyof TuttiFruttiEventData;

/** One of Tutti Frutti's events, its data checked. */
export type KnownTuttiFruttiEvent = {
	readonly [Type in TuttiFruttiEventType]: {
		readonly type: Type;
		readonly data: TuttiFruttiEventData[Type];
	};
}[TuttiFruttiEventType];

const ids = arrayOf(string);
const scores = recordOf(number);

const DATA: { readonly [Type in TuttiFruttiEventType]: Reader<TuttiFruttiEventData[Type]> } = {
	// It carries no data, so whatever comes with it isn't read.
	category_write_started: () => ({}),
	ready_progress: object((data) => ({
		phase: data.required('phase', oneOf(['category_write', 'review', 'round_result'])),
		ready: data.required('ready', number),
		total: data.required('total', number),
	})),
	category_draw_started: object((data) => ({
		candidates: data.required('candidates', number),
	})),
	categories_set: object((data) => ({
		written: data.required('written', number),
		played: data.required('played', number),
		fromDeck: data.required('fromDeck', number),
	})),
	round_started: object((data) => ({
		round: data.required('round', number),
		letter: data.required('letter', string),
		categories: data.required('categories', ids),
		writeEndsAt: data.required('writeEndsAt', number),
	})),
	basta_called: object((data) => ({
		round: data.required('round', number),
		by: data.required('by', string),
		closingAt: data.required('closingAt', number),
	})),
	review_started: object((data) => ({
		round: data.required('round', number),
		closedBy: data.required('closedBy', oneOf(TUTTI_FRUTTI_CLOSINGS)),
	})),
	review_step: object((data) => ({
		round: data.required('round', number),
		index: data.required('index', number),
	})),
	objection_changed: object((data) => ({
		round: data.required('round', number),
		index: data.required('index', number),
		group: data.required('group', number),
		objectors: data.required('objectors', ids),
	})),
	round_ended: object((data) => ({
		round: data.required('round', number),
		points: data.required('points', scores),
		scores: data.required('scores', scores),
		bastaPenalty: data.required('bastaPenalty', nullable(string)),
	})),
	game_over: object((data) => ({
		scores: data.required('scores', scores),
		winners: data.required('winners', ids),
		tiebreak: data.required('tiebreak', oneOf(TUTTI_FRUTTI_TIEBREAKS)),
		reason: data.required('reason', oneOf(TUTTI_FRUTTI_END_REASONS)),
	})),
};

/**
 * Reads one of Tutti Frutti's events. Null for any other type, the room's own or a newer one, which
 * isn't Tutti Frutti's to read. Throws a ProtocolError when a Tutti Frutti event's data is
 * off-shape: the view still holds, so the caller can skip the event and go on.
 */
export function readTuttiFruttiEvent(event: RoomEvent): KnownTuttiFruttiEvent | null {
	// Only its own keys: a `constructor` event mustn't find Object's.
	if (!Object.prototype.hasOwnProperty.call(DATA, event.type)) return null;
	const type = event.type as TuttiFruttiEventType;
	const read = DATA[type] as Reader<unknown>;
	return { type, data: read(event.data, `event.${type}.data`) } as KnownTuttiFruttiEvent;
}
