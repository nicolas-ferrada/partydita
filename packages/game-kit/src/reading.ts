// What every game's screen reads from the room's snapshot besides its own views: a view read with
// the game's own reader, as nothing to draw when it's off the API's shape, who the player is, whether
// they host, play or watch, whether the room is live, its step, the phase's deadline, who's who,
// whether the screen is a stream page, where the player never hosts and no private view is read,
// whether the player is in the audience, playing as its seat, the room's audience as everyone sees
// it, and whether the player's streamer mode is on.
import { ProtocolError } from '@partydita/protocol';
import type { GameCrowd, GameSeat, GameSnapshot } from './context';

/** Reads what's off the API's shape as nothing to draw; any other failure is a mistake here. */
export function orNull<T>(read: () => T): T | null {
	try {
		return read();
	} catch (error) {
		if (error instanceof ProtocolError) return null;
		throw error;
	}
}

/** What a game's screen reads of the room, the same for every game. A snapshot, replaced whole. */
export interface ScreenRoom {
	/** The player's own id: the audience's seat's, where they're in the audience. */
	readonly you: string;
	/**
	 * The player hosts the room, so the host's controls are theirs: never on a stream page, where
	 * nobody presses them and the server would take none of their actions.
	 */
	readonly hosting: boolean;
	/**
	 * The screen is a stream page: the game draws "Hidden on stream" wherever it would have drawn the
	 * player's private view, and tells its frame, which leaves out what a stream has no use for.
	 */
	readonly onStream: boolean;
	/**
	 * The player is in the room's audience, playing as its seat: their moves are votes, which the room
	 * keeps with no view of them, and their private view, where the game has one, is the seat's.
	 */
	readonly inAudience: boolean;
	/**
	 * The room's audience as everyone sees it, or null where the screen knows nothing of it: the game
	 * hands it to its frame, under which game-kit's pieces show it.
	 */
	readonly crowd: GameCrowd | null;
	/**
	 * The player's streamer mode is on: the game draws its game-breaking secrets in the secret card
	 * (`SecretCard`), face down, and nowhere else.
	 */
	readonly streamerMode: boolean;
	/** The room is live. While it opens again, nothing goes out. */
	readonly live: boolean;
	/** The room's step, which every action on this phase carries. */
	readonly step: number;
	/** When the phase closes, on the server's clock, or null. Only the server closes it. */
	readonly deadline: number | null;
	/** Who plays, by id. */
	readonly seats: ReadonlyMap<string, GameSeat>;
}

export function screenRoomOf(snapshot: GameSnapshot): ScreenRoom {
	const onStream = snapshot.onStream === true;
	return {
		you: snapshot.you,
		hosting: !onStream && snapshot.host === snapshot.you,
		onStream,
		inAudience: snapshot.inAudience === true,
		crowd: snapshot.crowd ?? null,
		streamerMode: snapshot.streamerMode === true,
		live: snapshot.live,
		step: snapshot.step,
		deadline: snapshot.deadline,
		seats: new Map(snapshot.seats.map((seat) => [seat.id, seat])),
	};
}

/**
 * The player's private view, for the game's own reader to read, as the screen may draw it: the one
 * the snapshot holds, but never one on a stream page, which draws "Hidden on stream" in its place
 * whatever came, so that no secret reaches the stream even with a bug.
 */
export function privateViewOf(snapshot: GameSnapshot): unknown {
	return snapshot.onStream === true ? null : snapshot.private;
}

/**
 * Whether the player has no seat in what the view plays, so that they watch until it lets them in:
 * the room says they watch, or the view's `players` leave them out, as they leave out the audience's
 * seat until it sits. Without a view to read, the room alone says.
 */
export function watchingOf(
	snapshot: GameSnapshot,
	players: readonly string[] | undefined,
): boolean {
	return snapshot.watching || (players !== undefined && !players.includes(snapshot.you));
}
