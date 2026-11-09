// What the room's news brings from one screen of 21 to the next, which its sounds and the strip's
// cues follow: a hand dealt, a hand dealt straight to its result included; the hand on screen
// turning face up on this screen, at its moment on the server's clock (`turn.ts`); and the game's
// end. A screen that comes in after one of them shows it with no news of its own. Nothing here
// decides: the server deals, settles and ranks, and this only reads its views.
import { GAME_OVER_PHASE, type TwentyOneGame } from '@partydita/protocol';

/** What a screen shows of the game, to tell the next one's news by. */
export interface Shown {
	/** The phase and its view, or null while there's nothing to draw. */
	readonly game: TwentyOneGame | null;
	/** Every hand on screen has turned face up on it, as `followTurn` holds it. */
	readonly turned: boolean;
}

/** Whether `now` shows a hand dealt since `before`: one other than its own, played or settled. */
export function dealtBetween(before: TwentyOneGame, now: TwentyOneGame): boolean {
	return now.phase !== GAME_OVER_PHASE && now.view.hand !== before.view.hand;
}

/**
 * Whether every hand turned face up on this screen between `before` and `now`: the same hand, face
 * down on `before`, as it was played or settled before its moment, and turned on `now`. A screen
 * that comes in after the moment shows the hand turned, and saw no turn.
 */
export function turnedBetween(before: Shown, now: Shown): boolean {
	const was = before.game;
	const { game } = now;
	return (
		was !== null &&
		game?.phase === 'result' &&
		now.turned &&
		!before.turned &&
		was.view.hand === game.view.hand
	);
}

/** Whether the game's end came between `before` and `now`, after a hand or cut short in one. */
export function endedBetween(before: TwentyOneGame, now: TwentyOneGame): boolean {
	return before.phase !== GAME_OVER_PHASE && now.phase === GAME_OVER_PHASE;
}
