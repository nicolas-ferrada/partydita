// What the Impostor's screen draws, read from the room's snapshot alone: the phase and its public
// view, the player's own card for the round on screen, and who's who. The word and the role come
// only from the player's private view, and only for the round the public view is in, since the
// private view can lag a moment behind it.
import type { GameSeat, GameSnapshot } from '@partydita/game-kit';
import {
	ProtocolError,
	readImpostorGame,
	readImpostorPrivate,
	type ImpostorCategory,
	type ImpostorGame,
	type ImpostorPrivateView,
} from '@partydita/protocol';

/** The player's own card this round. */
export type Card =
	/** A civilian, who knows the word. */
	| { readonly kind: 'civilian'; readonly word: string; readonly category: ImpostorCategory }
	/** The impostor, who knows only the category. */
	| { readonly kind: 'impostor'; readonly category: ImpostorCategory }
	/**
	 * None: the player watches, their private view for this round hasn't come yet, or the round is
	 * over and its word public.
	 */
	| { readonly kind: 'none' };

/** A snapshot, replaced whole by the next one. */
export interface Screen {
	/**
	 * The phase and its public view, or null while there's nothing to draw: a phase this app doesn't
	 * know, as a newer server's, or a view off the API's shape. The next one it can read draws again.
	 */
	readonly game: ImpostorGame | null;
	readonly card: Card;
	/** Whom the player votes for in this ballot, from their private view, or null. */
	readonly myVote: string | null;
	readonly you: string;
	/** The player hosts the room, so the host's controls are theirs. */
	readonly hosting: boolean;
	/** The player has no seat this round: they watch until the next one lets them in. */
	readonly watching: boolean;
	/** The room is live. While it opens again, nothing goes out. */
	readonly live: boolean;
	/** The room's step, which every action on this phase carries. */
	readonly step: number;
	/** When the phase closes, on the server's clock, or null. Only the server closes it. */
	readonly deadline: number | null;
	/** Who plays, by id. */
	readonly seats: ReadonlyMap<string, GameSeat>;
}

const NO_CARD: Card = { kind: 'none' };

/** Reads what's off the API's shape as nothing to draw; any other failure is a mistake here. */
function orNull<T>(read: () => T): T | null {
	try {
		return read();
	} catch (error) {
		if (error instanceof ProtocolError) return null;
		throw error;
	}
}

/** A seated player's private view. */
type SeatView = Extract<NonNullable<ImpostorPrivateView>, { readonly myVote: string | null }>;

function cardOf(own: SeatView | null): Card {
	if (own === null) return NO_CARD;
	return own.role === 'civilian'
		? { kind: 'civilian', word: own.word, category: own.category }
		: { kind: 'impostor', category: own.category };
}

export function screenOf(snapshot: GameSnapshot): Screen {
	const game = orNull(() => readImpostorGame(snapshot));
	const own = orNull(() => readImpostorPrivate(snapshot.private));
	const seated = game?.view.players.includes(snapshot.you) ?? !snapshot.watching;
	const watching = snapshot.watching || !seated || own?.role === 'spectator';
	// A seated player's own view of the round on screen: one of the round before is left out.
	const fresh = !watching && own !== null && own.round === game?.view.round ? own : null;
	return {
		game,
		card: cardOf(fresh),
		myVote: fresh?.myVote ?? null,
		you: snapshot.you,
		hosting: snapshot.host === snapshot.you,
		watching,
		live: snapshot.live,
		step: snapshot.step,
		deadline: snapshot.deadline,
		seats: new Map(snapshot.seats.map((seat) => [seat.id, seat])),
	};
}
