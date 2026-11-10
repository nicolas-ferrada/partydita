// What 21's screen draws, read from the room's snapshot alone: the phase and its public view, the
// same for everyone, who's who, whether the player watches, as the room or the view says, and the
// player's own cards, from their own view of the hand on screen. Those are drawn on this screen
// alone, never on a stream page, and never logged.
import {
	orNull,
	privateViewOf,
	screenRoomOf,
	watchingOf,
	type GameSnapshot,
	type ScreenRoom,
} from '@partydita/game-kit';
import {
	GAME_OVER_PHASE,
	readTwentyOneGame,
	readTwentyOnePrivate,
	type TwentyOneGame,
	type TwentyOnePrivateView,
} from '@partydita/protocol';

/** The player's own hand, as their private view has it. */
export type OwnHand = NonNullable<TwentyOnePrivateView>;

/** A snapshot, replaced whole by the next one. */
export interface Screen extends ScreenRoom {
	/**
	 * The phase and its public view, or null while there's nothing to draw: a phase this app doesn't
	 * know, as a newer server's, a view off the API's shape, or one of other rules than the duel's.
	 * The next one it can read draws again.
	 */
	readonly game: TwentyOneGame | null;
	/** The player has no seat, or no hand this deal: they watch until the next one seats them. */
	readonly watching: boolean;
	/**
	 * The player's own cards in the hand on screen, or null: none dealt to them, the hand settled, or
	 * their own view is still the last hand's, as it may be for a moment.
	 */
	readonly own: OwnHand | null;
}

/** Whether `id` was dealt into the hand on screen: never Object's own keys, for an id as `constructor`. */
const dealt = (game: TwentyOneGame, id: string): boolean =>
	Object.prototype.hasOwnProperty.call(game.view.hands, id);

export function screenOf(snapshot: GameSnapshot): Screen {
	const game = orNull(() => readTwentyOneGame(snapshot));
	const own = orNull(() => readTwentyOnePrivate(privateViewOf(snapshot)));
	// The podium keeps the last hand's cards: whoever is ranked there plays it, dealt in or not.
	const outOfTheHand =
		game !== null && game.phase !== GAME_OVER_PHASE && !dealt(game, snapshot.you);
	return {
		...screenRoomOf(snapshot),
		game,
		watching: watchingOf(snapshot, game?.view.players) || outOfTheHand,
		own: game !== null && own !== null && own.hand === game.view.hand ? own : null,
	};
}
