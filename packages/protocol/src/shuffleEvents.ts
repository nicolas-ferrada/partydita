// What happened in the running Zapping, for a screen to animate or announce. Its events come in the
// room's list, next to the room's own and a round game's, which are that game's to read; the view
// is the truth, and a screen draws from it.
import { arrayOf, number, object, oneOf, recordOf, string, type Reader } from './parse';
import type { RoomEvent } from './roomEvents';
import {
	SHUFFLE_END_REASONS,
	SHUFFLE_TIEBREAKS,
	type ShuffleEndReason,
	type ShuffleTiebreak,
} from './shuffleView';

/** A round, and its game, kept a string so that a game this app doesn't know still reads. */
interface StageGame {
	readonly stage: number;
	readonly game: string;
}

/** Each of the Zapping's events, by type, with its data. */
export interface ShuffleEventData {
	/** The wheel spins and lands on `game`: again for the same round after a skip. */
	readonly stage_spin: StageGame;
	/** A round begins: its game's own start events follow in the same message. */
	readonly stage_started: StageGame;
	/** The host skipped `game`: a spin, or the podium, follows in the same message. */
	readonly stage_skipped: StageGame;
	/**
	 * A round ended, after its game's last events. `points` holds the match points each won in it,
	 * already doubled when it counted double, the audience's seat's too when it played.
	 */
	readonly stage_ended: StageGame & { readonly points: Readonly<Record<string, number>> };
	/**
	 * The match's podium starts (`game_over`). A round game's own podium event is never sent: its
	 * podium is skipped.
	 */
	readonly game_over: {
		readonly scores: Readonly<Record<string, number>>;
		readonly winners: readonly string[];
		readonly tiebreak: ShuffleTiebreak;
		readonly reason: ShuffleEndReason;
	};
}

export type ShuffleEventType = keyof ShuffleEventData;

/** One of the Zapping's events, its data checked. */
export type KnownShuffleEvent = {
	readonly [Type in ShuffleEventType]: {
		readonly type: Type;
		readonly data: ShuffleEventData[Type];
	};
}[ShuffleEventType];

const stageGame: Reader<StageGame> = object((data) => ({
	stage: data.required('stage', number),
	game: data.required('game', string),
}));

const DATA: { readonly [Type in ShuffleEventType]: Reader<ShuffleEventData[Type]> } = {
	stage_spin: stageGame,
	stage_started: stageGame,
	stage_skipped: stageGame,
	stage_ended: object((data) => ({
		stage: data.required('stage', number),
		game: data.required('game', string),
		points: data.required('points', recordOf(number)),
	})),
	game_over: object((data) => ({
		scores: data.required('scores', recordOf(number)),
		winners: data.required('winners', arrayOf(string)),
		tiebreak: data.required('tiebreak', oneOf(SHUFFLE_TIEBREAKS)),
		reason: data.required('reason', oneOf(SHUFFLE_END_REASONS)),
	})),
};

/**
 * Reads one of the Zapping's events. Null for any other type, a round game's, the room's own or a
 * newer one, which isn't the Zapping's to read. Throws a ProtocolError when a Zapping event's data
 * is off-shape: the view still holds, so the caller can skip the event and go on.
 */
export function readShuffleEvent(event: RoomEvent): KnownShuffleEvent | null {
	// Only its own keys: a `constructor` event mustn't find Object's.
	if (!Object.prototype.hasOwnProperty.call(DATA, event.type)) return null;
	const type = event.type as ShuffleEventType;
	const read = DATA[type] as Reader<unknown>;
	return { type, data: read(event.data, `event.${type}.data`) } as KnownShuffleEvent;
}
