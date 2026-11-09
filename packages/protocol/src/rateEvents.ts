// What happened in the running Rate, for a screen to animate or announce. Its events come in the
// room's list, next to the room's own; the view is the truth, and a screen draws from it.
import { arrayOf, number, object, oneOf, recordOf, string, type Reader } from './parse';
import { RATE_END_REASONS, type RateEndReason } from './rateView';
import type { RoomEvent } from './roomEvents';

type Scores = Readonly<Record<string, number>>;

/** Each of Rate's events, by type, with its data. */
export interface RateEventData {
	/** A round starts, with `writing`, about its subject. */
	readonly round_started: { readonly round: number; readonly subject: string };
	/**
	 * Someone sent a but, or is done with the round's result, and not everyone is yet. `total`
	 * counts the seated players here, never the audience's seat.
	 */
	readonly ready_progress: {
		readonly phase: 'writing' | 'round_result';
		readonly ready: number;
		readonly total: number;
	};
	/** The writing closed, with this many buts to play. */
	readonly writing_closed: { readonly round: number; readonly buts: number };
	/** A but goes on screen, and `rating` starts: `index` is the view's new one. */
	readonly rating_started: { readonly round: number; readonly index: number };
	/**
	 * Someone guessed the but on screen, and not everyone has. Its `total` counts the audience's
	 * seat once a member voted: the view's `guessed` of `guessers` is what to show.
	 */
	readonly rate_progress: {
		readonly index: number;
		readonly rated: number;
		readonly total: number;
	};
	/** A but is revealed, and `reveal` starts: the view's `rated` has it, last. */
	readonly but_revealed: { readonly round: number; readonly index: number };
	/** The round was scored, and `round_result` starts: its points, and the totals. */
	readonly round_ended: {
		readonly round: number;
		readonly points: Scores;
		readonly scores: Scores;
	};
	/** The podium starts (`game_over`). */
	readonly game_over: {
		readonly scores: Scores;
		readonly winners: readonly string[];
		readonly reason: RateEndReason;
	};
}

export type RateEventType = keyof RateEventData;

/** One of Rate's events, its data checked. */
export type KnownRateEvent = {
	readonly [Type in RateEventType]: {
		readonly type: Type;
		readonly data: RateEventData[Type];
	};
}[RateEventType];

const scores = recordOf(number);

const roundIndex = object((data) => ({
	round: data.required('round', number),
	index: data.required('index', number),
}));

const DATA: { readonly [Type in RateEventType]: Reader<RateEventData[Type]> } = {
	round_started: object((data) => ({
		round: data.required('round', number),
		subject: data.required('subject', string),
	})),
	ready_progress: object((data) => ({
		phase: data.required('phase', oneOf(['writing', 'round_result'])),
		ready: data.required('ready', number),
		total: data.required('total', number),
	})),
	writing_closed: object((data) => ({
		round: data.required('round', number),
		buts: data.required('buts', number),
	})),
	rating_started: roundIndex,
	rate_progress: object((data) => ({
		index: data.required('index', number),
		rated: data.required('rated', number),
		total: data.required('total', number),
	})),
	but_revealed: roundIndex,
	round_ended: object((data) => ({
		round: data.required('round', number),
		points: data.required('points', scores),
		scores: data.required('scores', scores),
	})),
	game_over: object((data) => ({
		scores: data.required('scores', scores),
		winners: data.required('winners', arrayOf(string)),
		reason: data.required('reason', oneOf(RATE_END_REASONS)),
	})),
};

/**
 * Reads one of Rate's events. Null for any other type, the room's own or a newer one, which isn't
 * Rate's to read. Throws a ProtocolError when a Rate event's data is off-shape: the view still
 * holds, so the caller can skip the event and go on.
 */
export function readRateEvent(event: RoomEvent): KnownRateEvent | null {
	// Only its own keys: a `constructor` event mustn't find Object's.
	if (!Object.prototype.hasOwnProperty.call(DATA, event.type)) return null;
	const type = event.type as RateEventType;
	const read = DATA[type] as Reader<unknown>;
	return { type, data: read(event.data, `event.${type}.data`) } as KnownRateEvent;
}
