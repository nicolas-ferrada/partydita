// What every game's screen reads from the room's snapshot besides its own views: a view read with
// the game's own reader, as nothing to draw when it's off the API's shape, who the player is, whether
// they host, lead the room's flow, play or watch, whether the room is live, its step, the phase's
// deadline, who's who, whether the player is in the audience, playing as its seat, the room's
// audience as everyone sees it, whether the player's streamer mode is on, and whether the game plays
// as a round of a match. And what follows from it alike in every game: whether the game's host
// controls are the player's, and its controls that move it on, and the total the header's chip shows.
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
	 * The player hosts the room, which a public room never has, so the room's "End game" is theirs,
	 * and the game's own controls that cut someone else short too, as skipping a turn, where they have
	 * a seat in it (`hostSeated`).
	 */
	readonly hosting: boolean;
	/**
	 * The player leads the room's flow (`GameSnapshot.mayLead`): its host, and in a public room,
	 * anyone seated in it. The game's controls that move it on past what's already over, as "Next" at
	 * a round's result and its podium's "Back to the lobby", are theirs, where they have a seat in it
	 * (`leadSeated`).
	 */
	readonly leading: boolean;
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
	/**
	 * The game plays as one round of a match, as the Zapping's (`GameSnapshot.asRound`), whose banner
	 * says which round it is, and the table when one who watches plays.
	 */
	readonly asRound: boolean;
}

export function screenRoomOf(snapshot: GameSnapshot): ScreenRoom {
	return {
		you: snapshot.you,
		hosting: snapshot.host === snapshot.you,
		leading: snapshot.mayLead ?? snapshot.host === snapshot.you,
		inAudience: snapshot.inAudience === true,
		crowd: snapshot.crowd ?? null,
		streamerMode: snapshot.streamerMode === true,
		live: snapshot.live,
		step: snapshot.step,
		deadline: snapshot.deadline,
		seats: new Map(snapshot.seats.map((seat) => [seat.id, seat])),
		asRound: snapshot.asRound === true,
	};
}

/**
 * The player's private view, for the game's own reader to read, drawn on their own screen alone: in
 * streamer mode, what of it would break the game if a viewer saw it goes into the secret card.
 */
export function privateViewOf(snapshot: GameSnapshot): unknown {
	return snapshot.private;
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

/** Whether the player only watches the game. */
interface Watching {
	/** They have no seat in what the view plays, as the game reads it (`watchingOf`). */
	readonly watching: boolean;
}

/** What the screen says of the player: whether they host, and whether they only watch the game. */
interface Seated extends Watching {
	readonly hosting: boolean;
}

/** What the screen says of the player: whether they lead, and whether they only watch the game. */
interface SeatedLead extends Watching {
	readonly leading: boolean;
}

/**
 * Whether the game's own host controls are the player's, those that cut someone else short, as the
 * Impostor's skip of a turn: only a host who has a seat in it, since the room refuses a game's
 * action from one who only watches, as a host who came in mid-game. The room's "End game" is any
 * host's. A public room has no host, so nobody has them there.
 */
export function hostSeated({ hosting, watching }: Seated): boolean {
	return hosting && !watching;
}

/**
 * Whether the game's controls that move it on past what's already over are the player's, as "Next"
 * at a round's result and its podium's "Back to the lobby": only one who leads the room's flow and
 * has a seat in the game, since the room refuses a game's action from one who only watches.
 */
export function leadSeated({ leading, watching }: SeatedLead): boolean {
	return leading && !watching;
}

/**
 * The total the header's chip shows, from the player's `total` as the view counts it, or null for
 * the chip's "Points": none for one who watches, and in the audience, the seat's once it has scored.
 */
export function chipTotalOf(
	screen: Pick<ScreenRoom, 'inAudience'> & Pick<Seated, 'watching'>,
	total: number,
): number | null {
	if (screen.inAudience) return total > 0 ? total : null;
	return screen.watching ? null : total;
}
