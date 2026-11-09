// What happened in the running 21, for a screen to animate or announce. Its events come in the
// room's list, next to the room's own; the view is the truth, and a screen draws from it.
import { arrayOf, number, object, oneOf, recordOf, string, type Reader } from './parse';
import type { RoomEvent } from './roomEvents';
import {
	TWENTY_ONE_END_REASONS,
	TWENTY_ONE_TIEBREAKS,
	type TwentyOneEndReason,
	type TwentyOneTiebreak,
} from './twentyOneView';

/** Each of 21's events, by type, with its data. */
export interface TwentyOneEventData {
	/** A hand is dealt, the first one included. */
	readonly hand_dealt: { readonly hand: number };
	/**
	 * A seat took a card. It carries nothing, never who nor what card: the views before and after
	 * tell who.
	 */
	readonly hit: Readonly<Record<string, never>>;
	/** A seat stood. It carries nothing, as a hit. */
	readonly stand: Readonly<Record<string, never>>;
	/**
	 * The hand settled, and `result` starts. It may come in the same message as the next
	 * `hand_dealt`, when a hand is dealt straight to its result.
	 */
	readonly hand_result: { readonly hand: number };
	/** The podium starts (`game_over`). */
	readonly game_over: {
		readonly scores: Readonly<Record<string, number>>;
		readonly winners: readonly string[];
		readonly tiebreak: TwentyOneTiebreak;
		readonly reason: TwentyOneEndReason;
	};
}

export type TwentyOneEventType = keyof TwentyOneEventData;

/** One of 21's events, its data checked. */
export type KnownTwentyOneEvent = {
	readonly [Type in TwentyOneEventType]: {
		readonly type: Type;
		readonly data: TwentyOneEventData[Type];
	};
}[TwentyOneEventType];

const hand = object((data) => ({ hand: data.required('hand', number) }));

const DATA: { readonly [Type in TwentyOneEventType]: Reader<TwentyOneEventData[Type]> } = {
	hand_dealt: hand,
	// They carry no data, so whatever comes with them isn't read.
	hit: () => ({}),
	stand: () => ({}),
	hand_result: hand,
	game_over: object((data) => ({
		scores: data.required('scores', recordOf(number)),
		winners: data.required('winners', arrayOf(string)),
		tiebreak: data.required('tiebreak', oneOf(TWENTY_ONE_TIEBREAKS)),
		reason: data.required('reason', oneOf(TWENTY_ONE_END_REASONS)),
	})),
};

/**
 * Reads one of 21's events. Null for any other type, the room's own or a newer one, which isn't
 * 21's to read. Throws a ProtocolError when a 21 event's data is off-shape: the view still holds,
 * so the caller can skip the event and go on.
 */
export function readTwentyOneEvent(event: RoomEvent): KnownTwentyOneEvent | null {
	// Only its own keys: a `constructor` event mustn't find Object's.
	if (!Object.prototype.hasOwnProperty.call(DATA, event.type)) return null;
	const type = event.type as TwentyOneEventType;
	const read = DATA[type] as Reader<unknown>;
	return { type, data: read(event.data, `event.${type}.data`) } as KnownTwentyOneEvent;
}
