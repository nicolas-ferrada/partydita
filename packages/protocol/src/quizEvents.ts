// What happened in the running Trivia, for a screen to animate or announce. Its events come in the
// room's list, next to the room's own; the view is the truth, and a screen draws from it.
import { arrayOf, number, object, oneOf, recordOf, string, type Reader } from './parse';
import {
	QUIZ_END_REASONS,
	QUIZ_TIEBREAKS,
	type QuizEndReason,
	type QuizTiebreak,
} from './quizView';
import type { RoomEvent } from './roomEvents';

/** Each of Trivia's events, by type, with its data. */
export interface QuizEventData {
	/** A question opens (`question` starts), the first one included. */
	readonly question: { readonly index: number };
	/**
	 * Someone seated, or the audience's seat, answered. It carries nothing, never what they
	 * answered: the message's `by` says who, and the view's `answered` lists them.
	 */
	readonly answered: Readonly<Record<string, never>>;
	/** The question closed, and `reveal` starts. */
	readonly reveal: { readonly index: number };
	/** The podium starts (`game_over`). */
	readonly game_over: {
		readonly scores: Readonly<Record<string, number>>;
		readonly winners: readonly string[];
		readonly tiebreak: QuizTiebreak;
		readonly reason: QuizEndReason;
	};
}

export type QuizEventType = keyof QuizEventData;

/** One of Trivia's events, its data checked. */
export type KnownQuizEvent = {
	readonly [Type in QuizEventType]: {
		readonly type: Type;
		readonly data: QuizEventData[Type];
	};
}[QuizEventType];

const DATA: { readonly [Type in QuizEventType]: Reader<QuizEventData[Type]> } = {
	question: object((data) => ({ index: data.required('index', number) })),
	// It carries no data, so whatever comes with it isn't read.
	answered: () => ({}),
	reveal: object((data) => ({ index: data.required('index', number) })),
	game_over: object((data) => ({
		scores: data.required('scores', recordOf(number)),
		winners: data.required('winners', arrayOf(string)),
		tiebreak: data.required('tiebreak', oneOf(QUIZ_TIEBREAKS)),
		reason: data.required('reason', oneOf(QUIZ_END_REASONS)),
	})),
};

/**
 * Reads one of Trivia's events. Null for any other type, the room's own or a newer one, which
 * isn't Trivia's to read. Throws a ProtocolError when a Trivia event's data is off-shape: the view
 * still holds, so the caller can skip the event and go on.
 */
export function readQuizEvent(event: RoomEvent): KnownQuizEvent | null {
	// Only its own keys: a `constructor` event mustn't find Object's.
	if (!Object.prototype.hasOwnProperty.call(DATA, event.type)) return null;
	const type = event.type as QuizEventType;
	const read = DATA[type] as Reader<unknown>;
	return { type, data: read(event.data, `event.${type}.data`) } as KnownQuizEvent;
}
