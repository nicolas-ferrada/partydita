// What happened in the running Impostor, for a screen to animate or announce. Its events come in
// the room's list, next to the room's own; the view is the truth, and a screen draws from it.
import {
	IMPOSTOR_ABORT_REASONS,
	IMPOSTOR_END_REASONS,
	impostorCategory,
	impostorClue,
	impostorReveal,
	type ImpostorAbortReason,
	type ImpostorCategory,
	type ImpostorClue,
	type ImpostorEndReason,
	type ImpostorOutcome,
	type ImpostorReveal,
} from './impostorView';
import { arrayOf, nullable, number, object, oneOf, recordOf, string, type Reader } from './parse';
import type { RoomEvent } from './roomEvents';

/** The outcomes of a round that finished, rather than being cut short. */
const ENDED_OUTCOMES = ['escaped', 'caught_guessed', 'caught'] as const satisfies readonly Exclude<
	ImpostorOutcome,
	'aborted'
>[];

type Scores = Readonly<Record<string, number>>;

/** Each of the Impostor's events, by type, with its data. */
export interface ImpostorEventData {
	/** A round starts with `role_reveal`, the first one included. Private views change too. */
	readonly round_started: {
		readonly round: number;
		readonly totalRounds: number;
		readonly category: ImpostorCategory;
		readonly order: readonly string[];
		readonly laps: number;
	};
	/**
	 * Someone saw their role, or is ready to vote, and not everyone is yet. `total` counts the seated
	 * players.
	 */
	readonly ready_progress: {
		readonly phase: 'role_reveal' | 'discussion';
		readonly ready: number;
		readonly total: number;
	};
	/** A clue turn begins, until the phase's deadline. */
	readonly turn_started: {
		readonly lap: number;
		readonly turn: number;
		readonly playerId: string;
	};
	/** A turn ended, with a clue or a missed one. Several in a row when away players are skipped. */
	readonly clue_given: ImpostorClue;
	/** A suspect mark changed; null takes it back. */
	readonly suspect_marked: { readonly playerId: string; readonly targetId: string | null };
	/** A vote opens: the first ballot, or a runoff among its candidates. */
	readonly vote_started: {
		readonly runoff: boolean;
		readonly candidates: readonly string[] | null;
	};
	/**
	 * Someone voted, and the vote is still open. `voted` counts the audience's seat's ballot too,
	 * and `total` only the seated players.
	 */
	readonly vote_progress: {
		readonly runoff: boolean;
		readonly voted: number;
		readonly total: number;
	};
	/** A vote closed, and `vote_result` starts. */
	readonly votes_revealed: ImpostorReveal;
	/** The impostor was caught, and `impostor_guess` starts. */
	readonly guess_started: {
		readonly impostorId: string;
		readonly options: readonly string[];
		readonly attemptsLeft: number;
	};
	/** The impostor picked one of the options. */
	readonly guess_made: {
		readonly option: number;
		readonly correct: boolean;
		readonly attemptsLeft: number;
	};
	/**
	 * A round finished, and `round_result` starts: its points, and the totals. `guess` is the caught
	 * impostor's last wrong pick, if any.
	 */
	readonly round_ended: {
		readonly round: number;
		readonly word: string;
		readonly impostorId: string;
		readonly outcome: (typeof ENDED_OUTCOMES)[number];
		readonly points: Scores;
		readonly scores: Scores;
		readonly guess?: string;
	};
	/** A round was cut short, with no points: the impostor left, or too few players remain. */
	readonly round_aborted: {
		readonly round: number;
		readonly word: string;
		readonly impostorId: string;
		readonly outcome: 'aborted';
		readonly points: Scores;
		readonly scores: Scores;
		readonly reason: ImpostorAbortReason;
	};
	/** The podium starts (`game_over`). */
	readonly game_over: {
		readonly scores: Scores;
		readonly winners: readonly string[];
		readonly reason: ImpostorEndReason;
	};
}

export type ImpostorEventType = keyof ImpostorEventData;

/** One of the Impostor's events, its data checked. */
export type KnownImpostorEvent = {
	readonly [Type in ImpostorEventType]: {
		readonly type: Type;
		readonly data: ImpostorEventData[Type];
	};
}[ImpostorEventType];

const ids = arrayOf(string);
const scores = recordOf(number);

const DATA: { readonly [Type in ImpostorEventType]: Reader<ImpostorEventData[Type]> } = {
	round_started: object((data) => ({
		round: data.required('round', number),
		totalRounds: data.required('totalRounds', number),
		category: data.required('category', impostorCategory),
		order: data.required('order', ids),
		laps: data.required('laps', number),
	})),
	ready_progress: object((data) => ({
		phase: data.required('phase', oneOf(['role_reveal', 'discussion'])),
		ready: data.required('ready', number),
		total: data.required('total', number),
	})),
	turn_started: object((data) => ({
		lap: data.required('lap', number),
		turn: data.required('turn', number),
		playerId: data.required('playerId', string),
	})),
	clue_given: impostorClue,
	suspect_marked: object((data) => ({
		playerId: data.required('playerId', string),
		targetId: data.required('targetId', nullable(string)),
	})),
	vote_started: object((data) => ({
		runoff: data.required('runoff', oneOf([true, false])),
		candidates: data.required('candidates', nullable(ids)),
	})),
	vote_progress: object((data) => ({
		runoff: data.required('runoff', oneOf([true, false])),
		voted: data.required('voted', number),
		total: data.required('total', number),
	})),
	votes_revealed: impostorReveal,
	guess_started: object((data) => ({
		impostorId: data.required('impostorId', string),
		options: data.required('options', ids),
		attemptsLeft: data.required('attemptsLeft', number),
	})),
	guess_made: object((data) => ({
		option: data.required('option', number),
		correct: data.required('correct', oneOf([true, false])),
		attemptsLeft: data.required('attemptsLeft', number),
	})),
	round_ended: object((data) => ({
		round: data.required('round', number),
		word: data.required('word', string),
		impostorId: data.required('impostorId', string),
		outcome: data.required('outcome', oneOf(ENDED_OUTCOMES)),
		points: data.required('points', scores),
		scores: data.required('scores', scores),
		...data.optional('guess', string),
	})),
	round_aborted: object((data) => ({
		round: data.required('round', number),
		word: data.required('word', string),
		impostorId: data.required('impostorId', string),
		outcome: data.required('outcome', oneOf(['aborted'])),
		points: data.required('points', scores),
		scores: data.required('scores', scores),
		reason: data.required('reason', oneOf(IMPOSTOR_ABORT_REASONS)),
	})),
	game_over: object((data) => ({
		scores: data.required('scores', scores),
		winners: data.required('winners', ids),
		reason: data.required('reason', oneOf(IMPOSTOR_END_REASONS)),
	})),
};

/**
 * Reads one of the Impostor's events. Null for any other type, the room's own or a newer one, which
 * isn't the Impostor's to read. Throws a ProtocolError when an Impostor event's data is off-shape:
 * the view still holds, so the caller can skip the event and go on.
 */
export function readImpostorEvent(event: RoomEvent): KnownImpostorEvent | null {
	// Only its own keys: a `constructor` event mustn't find Object's.
	if (!Object.prototype.hasOwnProperty.call(DATA, event.type)) return null;
	const type = event.type as ImpostorEventType;
	const read = DATA[type] as Reader<unknown>;
	return { type, data: read(event.data, `event.${type}.data`) } as KnownImpostorEvent;
}
