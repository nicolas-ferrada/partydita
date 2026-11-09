// 21's private view: the player's own cards in the hand being played, which nobody else sees until
// it settles. Only ever drawn on the player's own screen.
import { arrayOf, nullable, number, object, oneOf, type Reader } from './parse';
import { twentyOneCard, type TwentyOneCard } from './twentyOneCards';

/**
 * The player's private view in 21, as `welcome.private` and `private` bring it: a seated player's
 * own hand in `play`, after the deal and after each of their hits; null in `result` and
 * `game_over`, once every card is public, and for one who watches.
 *
 * A new hand's `state` may come a moment before its private view, so for a moment it may still be
 * the last hand's: read the cards only for the hand on screen (`hand`).
 */
export type TwentyOnePrivateView = {
	readonly hand: number;
	/** Every card of the player's hand, in the order they came. */
	readonly cards: readonly TwentyOneCard[];
	/** The player stood, reached 21, a 21 of two cards included, or went over. */
	readonly done: boolean;
} | null;

const privateView: Reader<NonNullable<TwentyOnePrivateView>> = object((view) => ({
	hand: view.required('hand', number),
	cards: view.required('cards', arrayOf(twentyOneCard)),
	done: view.required('done', oneOf([true, false])),
}));

/**
 * Reads the player's private view of the running 21. Throws a ProtocolError when it's off-shape.
 */
export function readTwentyOnePrivate(data: unknown): TwentyOnePrivateView {
	return nullable(privateView)(data, 'private');
}
