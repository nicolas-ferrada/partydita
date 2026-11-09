// When a hand of 21 turns face up, as the production client turns every hand at once: in the hand's
// result, at the moment the API's contract documents (the protocol's `twentyOneTurnAt`), on the
// server's clock, the same moment for everyone, after a reconnection too. Until then, nothing on
// screen tells how the hand went. Each hand turns at its own moment, a hand dealt straight to its
// result included, whose phase doesn't change. A screen that saw a hand turn holds it so for the rest
// of the hand, even as a new estimate moves the clock back: its cards never turn face down again.
import { twentyOneTurnAt, type TwentyOneGame } from '@partydita/protocol';

/** The moment the hand on screen turns face up, on the server's clock, in its result; else null. */
export function turnAwaited(game: TwentyOneGame | null): number | null {
	return game?.phase === 'result' ? twentyOneTurnAt(game.view) : null;
}

/**
 * Whether the hand on screen has turned face up, by the server's clock at `now`, or null while it
 * isn't known: only in its result, once the clock reaches its moment.
 */
export function hasTurned(game: TwentyOneGame | null, now: number | null): boolean {
	const at = turnAwaited(game);
	return at !== null && now !== null && now >= at;
}

/** Whether each hand a screen shows has turned, held once it did. */
export interface Turn {
	/** Whether the hand of `game` has turned on this screen, by the server's clock at `now`. */
	of(game: TwentyOneGame | null, now: number | null): boolean;
}

/** Follows a screen's hands as they turn, from one snapshot and clock read to the next. */
export function followTurn(): Turn {
	// The hand that turned here, by its number and its moment, which only its own result has.
	let held: string | null = null;
	return {
		of(game, now) {
			const at = turnAwaited(game);
			if (game === null || at === null) return false;
			const hand = `${game.view.hand}@${at}`;
			if (held === hand) return true;
			if (!hasTurned(game, now)) return false;
			held = hand;
			return true;
		},
	};
}
