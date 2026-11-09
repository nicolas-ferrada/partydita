// What happened in the running Hidden Word, for a screen to animate or announce. Its events come in
// the room's list, next to the room's own; the view is the truth, and a screen draws from it.
import {
	HIDDEN_WORD_END_REASONS,
	HIDDEN_WORD_OUTCOMES,
	hiddenWordCategory,
	type HiddenWordCategory,
	type HiddenWordEndReason,
	type HiddenWordOutcome,
} from './hiddenWordView';
import { arrayOf, nullable, number, object, oneOf, recordOf, string, type Reader } from './parse';
import type { RoomEvent } from './roomEvents';

type Scores = Readonly<Record<string, number>>;

/** Each of Hidden Word's events, by type, with its data. */
export interface HiddenWordEventData {
	/** A word starts, the first one included, with how many tiles it has. Its first turn follows. */
	readonly word_started: {
		readonly round: number;
		readonly category: HiddenWordCategory;
		readonly length: number;
	};
	/** A turn starts. */
	readonly turn_started: { readonly turn: number; readonly playerId: string };
	/** Someone asked for a letter: `hits` is how many tiles it uncovered, 0 for a mistake. */
	readonly letter_asked: { readonly by: string; readonly letter: string; readonly hits: number };
	/** Someone's guess was wrong: uppercase and cleaned up. */
	readonly guess_missed: { readonly by: string; readonly text: string };
	/** The turn ran out: a mistake, unless it was the audience's seat's. */
	readonly turn_timeout: { readonly by: string };
	/** The word ended, and `word_result` starts: its points, and the totals. */
	readonly word_ended: {
		readonly round: number;
		readonly word: string;
		readonly outcome: HiddenWordOutcome;
		/** Null when the balloon popped. */
		readonly by: string | null;
		readonly points: Scores;
		readonly scores: Scores;
	};
	/**
	 * Someone is ready for the next word, and not everyone is yet. `total` counts the connected seated
	 * players, the audience's seat too, which is never ready.
	 */
	readonly ready_progress: {
		readonly phase: 'word_result';
		readonly ready: number;
		readonly total: number;
	};
	/** The podium starts (`game_over`). */
	readonly game_over: {
		readonly scores: Scores;
		readonly winners: readonly string[];
		readonly reason: HiddenWordEndReason;
	};
}

export type HiddenWordEventType = keyof HiddenWordEventData;

/** One of Hidden Word's events, its data checked. */
export type KnownHiddenWordEvent = {
	readonly [Type in HiddenWordEventType]: {
		readonly type: Type;
		readonly data: HiddenWordEventData[Type];
	};
}[HiddenWordEventType];

const scores = recordOf(number);

const DATA: { readonly [Type in HiddenWordEventType]: Reader<HiddenWordEventData[Type]> } = {
	word_started: object((data) => ({
		round: data.required('round', number),
		category: data.required('category', hiddenWordCategory),
		length: data.required('length', number),
	})),
	turn_started: object((data) => ({
		turn: data.required('turn', number),
		playerId: data.required('playerId', string),
	})),
	letter_asked: object((data) => ({
		by: data.required('by', string),
		letter: data.required('letter', string),
		hits: data.required('hits', number),
	})),
	guess_missed: object((data) => ({
		by: data.required('by', string),
		text: data.required('text', string),
	})),
	turn_timeout: object((data) => ({ by: data.required('by', string) })),
	word_ended: object((data) => ({
		round: data.required('round', number),
		word: data.required('word', string),
		outcome: data.required('outcome', oneOf(HIDDEN_WORD_OUTCOMES)),
		by: data.required('by', nullable(string)),
		points: data.required('points', scores),
		scores: data.required('scores', scores),
	})),
	ready_progress: object((data) => ({
		phase: data.required('phase', oneOf(['word_result'])),
		ready: data.required('ready', number),
		total: data.required('total', number),
	})),
	game_over: object((data) => ({
		scores: data.required('scores', scores),
		winners: data.required('winners', arrayOf(string)),
		reason: data.required('reason', oneOf(HIDDEN_WORD_END_REASONS)),
	})),
};

/**
 * Reads one of Hidden Word's events. Null for any other type, the room's own or a newer one, which
 * isn't Hidden Word's to read. Throws a ProtocolError when a Hidden Word event's data is off-shape:
 * the view still holds, so the caller can skip the event and go on.
 */
export function readHiddenWordEvent(event: RoomEvent): KnownHiddenWordEvent | null {
	// Only its own keys: a `constructor` event mustn't find Object's.
	if (!Object.prototype.hasOwnProperty.call(DATA, event.type)) return null;
	const type = event.type as HiddenWordEventType;
	const read = DATA[type] as Reader<unknown>;
	return { type, data: read(event.data, `event.${type}.data`) } as KnownHiddenWordEvent;
}
