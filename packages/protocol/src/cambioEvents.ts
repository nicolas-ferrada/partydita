// What happened in the running ¡Cambio!, for a screen to animate or announce. Its events come in the
// room's list, next to the room's own; the view is the truth, and a screen draws from it.
import { CAMBIO_END_REASONS, type CambioEndReason } from './cambioView';
import { arrayOf, number, object, oneOf, recordOf, string, type Reader } from './parse';
import type { RoomEvent } from './roomEvents';

/** Each of ¡Cambio!'s events, by type, with its data. */
export interface CambioEventData {
	/** A block's play starts (`ready` → `playing`): for a screen that came in late. */
	readonly block_started: { readonly block: number };
	/**
	 * A failure cost a heart, at once, before the public view says it: what's left, the player's own
	 * in mode `last` (`hearts`), or the pair's in mode `duo` (`shared`).
	 */
	readonly heart_lost: {
		readonly by: string;
		readonly block: number;
		readonly i: number;
		readonly hearts?: number;
		readonly shared?: number;
	};
	/** The podium starts (`game_over`). */
	readonly game_over: {
		readonly scores: Readonly<Record<string, number>>;
		readonly winners: readonly string[];
		readonly reason: CambioEndReason;
	};
}

export type CambioEventType = keyof CambioEventData;

/** One of ¡Cambio!'s events, its data checked. */
export type KnownCambioEvent = {
	readonly [Type in CambioEventType]: {
		readonly type: Type;
		readonly data: CambioEventData[Type];
	};
}[CambioEventType];

const DATA: { readonly [Type in CambioEventType]: Reader<CambioEventData[Type]> } = {
	block_started: object((data) => ({ block: data.required('block', number) })),
	heart_lost: object((data) => ({
		by: data.required('by', string),
		block: data.required('block', number),
		i: data.required('i', number),
		...data.optional('hearts', number),
		...data.optional('shared', number),
	})),
	game_over: object((data) => ({
		scores: data.required('scores', recordOf(number)),
		winners: data.required('winners', arrayOf(string)),
		reason: data.required('reason', oneOf(CAMBIO_END_REASONS)),
	})),
};

/**
 * Reads one of ¡Cambio!'s events. Null for any other type, the room's own or a newer one. Throws a
 * ProtocolError when a ¡Cambio! event's data is off-shape: the view still holds, so the caller can
 * skip the event and go on.
 */
export function readCambioEvent(event: RoomEvent): KnownCambioEvent | null {
	// Only its own keys: a `constructor` event mustn't find Object's.
	if (!Object.prototype.hasOwnProperty.call(DATA, event.type)) return null;
	const type = event.type as CambioEventType;
	const read = DATA[type] as Reader<unknown>;
	return { type, data: read(event.data, `event.${type}.data`) } as KnownCambioEvent;
}
