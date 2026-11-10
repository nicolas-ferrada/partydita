// What Trivia's screen draws, read from the room's snapshot alone: the phase and its public view, the
// same for everyone, the player's own private view, drawn on their screen alone and never read on
// a stream page, and who's who.
import {
	orNull,
	privateViewOf,
	screenRoomOf,
	watchingOf,
	type GameSnapshot,
	type ScreenRoom,
} from '@partydita/game-kit';
import {
	readQuizGame,
	readQuizPrivate,
	type QuizGame,
	type QuizPrivateView,
} from '@partydita/protocol';

/** A snapshot, replaced whole by the next one. */
export interface Screen extends ScreenRoom {
	/**
	 * The phase and its public view, or null while there's nothing to draw: a phase this app doesn't
	 * know, as a newer server's, or a view off the API's shape.
	 */
	readonly game: QuizGame | null;
	/**
	 * The player's own view: their answer to the open question, or that they watch it. Null where
	 * they have none, as once the answers are public, or when it's off the API's shape. It may still
	 * be the last question's for a moment: read it only for the question on screen.
	 */
	readonly own: QuizPrivateView;
	/**
	 * The player has no seat this question: they watch until the next one lets them in, as the room
	 * says, as the view's players leave them out, or as their own view of this question says.
	 */
	readonly watching: boolean;
}

export function screenOf(snapshot: GameSnapshot): Screen {
	const game = orNull(() => readQuizGame(snapshot));
	const own = orNull(() => readQuizPrivate(privateViewOf(snapshot)));
	return {
		...screenRoomOf(snapshot),
		game,
		own,
		watching:
			watchingOf(snapshot, game?.view.players) ||
			(own?.role === 'spectator' && own.index === game?.view.index),
	};
}
