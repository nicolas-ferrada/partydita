// What the Impostor's screen draws, read from the room's snapshot alone: the phase and its public
// view, the player's own card for the round on screen, and who's who. The word and the role come
// only from the player's private view, and only for the round the public view is in, since the
// private view can lag a moment behind it, and never on a stream page, whatever came. Someone in the
// audience plays its seat as a detective once the view seats it, with no card: the game has no
// private view for the seat, so none is read for them, whatever came.
import {
	orNull,
	privateViewOf,
	screenRoomOf,
	watchingOf,
	type GameSnapshot,
	type ScreenRoom,
} from '@partydita/game-kit';
import {
	AUDIENCE_SEAT,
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
export interface Screen extends ScreenRoom {
	/**
	 * The phase and its public view, or null while there's nothing to draw: a phase this app doesn't
	 * know, as a newer server's, or a view off the API's shape. The next one it can read draws again.
	 */
	readonly game: ImpostorGame | null;
	readonly card: Card;
	/** Whom the player votes for in this ballot, from their private view, or null. */
	readonly myVote: string | null;
	/** The player has no seat this round: they watch until the next one lets them in. */
	readonly watching: boolean;
	/**
	 * The player is in the audience, whose seat the view seats in its scores from the round it sits
	 * for: a detective, with no word and no clue, who votes on the suspect and guesses the word.
	 */
	readonly detective: boolean;
}

const NO_CARD: Card = { kind: 'none' };

/** A seated player's private view. */
type SeatView = Extract<NonNullable<ImpostorPrivateView>, { readonly myVote: string | null }>;

function cardOf(own: SeatView | null): Card {
	if (own === null) return NO_CARD;
	return own.role === 'civilian'
		? { kind: 'civilian', word: own.word, category: own.category }
		: { kind: 'impostor', category: own.category };
}

export function screenOf(snapshot: GameSnapshot): Screen {
	const room = screenRoomOf(snapshot);
	const game = orNull(() => readImpostorGame(snapshot));
	const own = room.inAudience ? null : orNull(() => readImpostorPrivate(privateViewOf(snapshot)));
	const detective = room.inAudience && game?.view.scores[AUDIENCE_SEAT] !== undefined;
	const watching =
		!detective && (watchingOf(snapshot, game?.view.players) || own?.role === 'spectator');
	// A seated player's own view of the round on screen: one of the round before is left out.
	const fresh =
		!watching && own !== null && own.role !== 'spectator' && own.round === game?.view.round
			? own
			: null;
	return {
		...room,
		game,
		card: cardOf(fresh),
		myVote: fresh?.myVote ?? null,
		watching,
		detective,
	};
}
