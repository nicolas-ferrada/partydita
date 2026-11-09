// What happened in the running Dilemma, for a screen to animate or announce. Its events come in the
// room's list, next to the room's own; the view is the truth, and a screen draws from it.
import { DILEMMA_END_REASONS, type DilemmaEndReason } from './dilemmaView';
import { arrayOf, number, object, oneOf, recordOf, string, type Reader } from './parse';
import type { RoomEvent } from './roomEvents';

/** Each of Dilemma's events, by type, with its data. */
export interface DilemmaEventData {
	/** A dilemma opens (`choose` starts), the first one included. */
	readonly dilemma: { readonly index: number };
	/**
	 * Someone seated, or the audience's seat, picked the dilemma for the first time; switching sides
	 * sends nothing. It carries nothing, never what they picked: the message's `by` says who, and
	 * the view's `picked` lists them.
	 */
	readonly picked: Readonly<Record<string, never>>;
	/** The dilemma's picks are revealed, and `reveal` starts. */
	readonly reveal: { readonly index: number };
	/** The podium starts (`game_over`). */
	readonly game_over: {
		readonly scores: Readonly<Record<string, number>>;
		readonly winners: readonly string[];
		readonly reason: DilemmaEndReason;
	};
}

export type DilemmaEventType = keyof DilemmaEventData;

/** One of Dilemma's events, its data checked. */
export type KnownDilemmaEvent = {
	readonly [Type in DilemmaEventType]: {
		readonly type: Type;
		readonly data: DilemmaEventData[Type];
	};
}[DilemmaEventType];

const DATA: { readonly [Type in DilemmaEventType]: Reader<DilemmaEventData[Type]> } = {
	dilemma: object((data) => ({ index: data.required('index', number) })),
	// It carries no data, so whatever comes with it isn't read.
	picked: () => ({}),
	reveal: object((data) => ({ index: data.required('index', number) })),
	game_over: object((data) => ({
		scores: data.required('scores', recordOf(number)),
		winners: data.required('winners', arrayOf(string)),
		reason: data.required('reason', oneOf(DILEMMA_END_REASONS)),
	})),
};

/**
 * Reads one of Dilemma's events. Null for any other type, the room's own or a newer one, which
 * isn't Dilemma's to read. Throws a ProtocolError when a Dilemma event's data is off-shape: the
 * view still holds, so the caller can skip the event and go on.
 */
export function readDilemmaEvent(event: RoomEvent): KnownDilemmaEvent | null {
	// Only its own keys: a `constructor` event mustn't find Object's.
	if (!Object.prototype.hasOwnProperty.call(DATA, event.type)) return null;
	const type = event.type as DilemmaEventType;
	const read = DATA[type] as Reader<unknown>;
	return { type, data: read(event.data, `event.${type}.data`) } as KnownDilemmaEvent;
}
