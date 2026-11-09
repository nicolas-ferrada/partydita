// What happened in the running awards, for a screen to animate or announce. Their events come in the
// room's list, next to the room's own; the view is the truth, and a screen draws from it.
import { number, object, type Reader } from './parse';
import type { RoomEvent } from './roomEvents';

/** Each of the awards' events, by type, with its data. */
export interface AwardsEventData {
	/** The ceremony starts (`intro`), with how many awards it will show. */
	readonly awards_started: { readonly awards: number };
	/** An award goes on screen (`award` starts). The view has it. */
	readonly award_shown: { readonly index: number };
	/** The night's table starts (`table`). It carries nothing. */
	readonly awards_table: Readonly<Record<string, never>>;
}

export type AwardsEventType = keyof AwardsEventData;

/** One of the awards' events, its data checked. */
export type KnownAwardsEvent = {
	readonly [Type in AwardsEventType]: {
		readonly type: Type;
		readonly data: AwardsEventData[Type];
	};
}[AwardsEventType];

const DATA: { readonly [Type in AwardsEventType]: Reader<AwardsEventData[Type]> } = {
	awards_started: object((data) => ({ awards: data.required('awards', number) })),
	award_shown: object((data) => ({ index: data.required('index', number) })),
	// It carries no data, so whatever comes with it isn't read.
	awards_table: () => ({}),
};

/**
 * Reads one of the awards' events. Null for any other type, the room's own or a newer one, which
 * isn't the awards' to read. Throws a ProtocolError when an awards event's data is off-shape: the
 * view still holds, so the caller can skip the event and go on.
 */
export function readAwardsEvent(event: RoomEvent): KnownAwardsEvent | null {
	// Only its own keys: a `constructor` event mustn't find Object's.
	if (!Object.prototype.hasOwnProperty.call(DATA, event.type)) return null;
	const type = event.type as AwardsEventType;
	const read = DATA[type] as Reader<unknown>;
	return { type, data: read(event.data, `event.${type}.data`) } as KnownAwardsEvent;
}
