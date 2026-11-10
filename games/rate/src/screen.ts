// What Rate's screen draws, read from the room's snapshot alone: the phase and its public view, what
// the player's private view holds for the round on screen, and who's who. The private view comes
// right after the public one that changed it, so for a moment it may still be the last round's, the
// last phase's or the last but's: it's read only for the round the public view is in, its writing
// only in the writing, and its guess only for the but on screen. A stream page reads none, and
// neither does someone in the audience, whose seat guesses with no number and no private view.
import {
	orNull,
	privateViewOf,
	screenRoomOf,
	watchingOf,
	type GameSnapshot,
	type ScreenRoom,
} from '@partydita/game-kit';
import {
	readRateGame,
	readRatePrivate,
	type RateGame,
	type RatePrivateView,
} from '@partydita/protocol';

/** A seated player's private view, by the phase it's of. */
type PlayerView = Extract<NonNullable<RatePrivateView>, { readonly role: 'player' }>;
type WritingView = Extract<PlayerView, { readonly ideasLeft: number }>;
type RatingView = Extract<PlayerView, { readonly index: number }>;

const isWriting = (view: PlayerView): view is WritingView => 'ideasLeft' in view;
const isRating = (view: PlayerView): view is RatingView => 'index' in view;

/** What the player has of the round's writing. */
export interface OwnWriting {
	/** The but they sent, as the server cleaned it, or null before they send one. */
	readonly but: string | null;
	/** A but they may take, or null. */
	readonly idea: string | null;
	/** How many more ideas they may ask for this round. */
	readonly ideasLeft: number;
}

/** What the player has of the but on screen while it's guessed. */
export interface OwnRating {
	/** It's their own, which they can't guess. */
	readonly own: boolean;
	/** Their guess, as the room holds it, or null. */
	readonly guess: number | null;
}

/** A snapshot, replaced whole by the next one. */
export interface Screen extends ScreenRoom {
	/**
	 * The phase and its public view, or null while there's nothing to draw: a phase this app doesn't
	 * know, as a newer server's, or a view off the API's shape. The next one it can read draws again.
	 */
	readonly game: RateGame | null;
	/** The player has no seat this round: they watch until the next one lets them in. */
	readonly watching: boolean;
	/**
	 * The player's secret number this round, which their view holds from the writing to the reveal,
	 * or null: none was dealt to them, as to one seated after the deal, or their view of the round
	 * isn't here.
	 */
	readonly number: number | null;
	/** What they have of the writing, in the writing. */
	readonly writing: OwnWriting | null;
	/** What they have of the but on screen, in the rating. */
	readonly rating: OwnRating | null;
}

export function screenOf(snapshot: GameSnapshot): Screen {
	const room = screenRoomOf(snapshot);
	const game = orNull(() => readRateGame(snapshot));
	const own = room.inAudience ? null : orNull(() => readRatePrivate(privateViewOf(snapshot)));
	const watching = watchingOf(snapshot, game?.view.players) || own?.role === 'spectator';
	// A seated player's own view of the round on screen: one of the round before is left out.
	const fresh =
		game !== null && !watching && own?.role === 'player' && own.round === game.view.round
			? own
			: null;
	return {
		...room,
		game,
		watching,
		number: fresh?.target ?? null,
		writing:
			game?.phase === 'writing' && fresh !== null && isWriting(fresh)
				? { but: fresh.but, idea: fresh.idea, ideasLeft: fresh.ideasLeft }
				: null,
		rating:
			game?.phase === 'rating' &&
			fresh !== null &&
			isRating(fresh) &&
			fresh.index === game.view.index
				? { own: fresh.own, guess: fresh.rating }
				: null,
	};
}
