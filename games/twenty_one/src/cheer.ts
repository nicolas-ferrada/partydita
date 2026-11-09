// What of the player's own hand the screen cheers, only as news, as the production client does: a
// 21 on the deal, once a hand, while the deal is fresh on the server's clock, so that a screen that
// comes in later in the hand, as a reconnection, shows the 21 without it; and a 21 a hit made, as
// the card that makes it comes. Both are their own hand's, on their screen alone.
import {
	isTwoCardTwentyOne,
	TWENTY_ONE_BEST,
	twentyOneHandValue,
	type TwentyOneCard,
	type TwentyOneGame,
} from '@partydita/protocol';
import { mineOf } from './mine';
import type { OwnHand } from './screen';

/** How long after the deal, on the server's clock, a 21 on the deal is still news. */
export const NATURAL_NEWS_MS = 3_000;

/** A 21 on the deal, or one a hit made. */
export type CheerKind = 'natural' | 'twentyOne';

/** What the screen cheers, in which hand. */
export interface Cheer {
	readonly hand: number;
	readonly kind: CheerKind;
}

/** The player's own hand as one snapshot shows it, to tell the next one's news by. */
export interface Held {
	readonly hand: number;
	/** When the hand was dealt, on the server's clock. */
	readonly dealtAt: number;
	readonly cards: readonly TwentyOneCard[];
	/** How many of their cards still show face down, until their own view comes. */
	readonly hidden: number;
}

/** The player `you`'s hand as `game` shows it, or null with none: one who watches, or the podium. */
export function heldOf(game: TwentyOneGame | null, own: OwnHand | null, you: string): Held | null {
	if (game === null || game.phase === 'game_over') return null;
	const mine = mineOf(game, own, you);
	if (mine === null) return null;
	const { hand, dealtAt } = game.view;
	return { hand, dealtAt, cards: mine.cards, hidden: mine.hidden };
}

const count = ({ cards, hidden }: Held): number => cards.length + hidden;

/**
 * What the screen cheers once the player's hand shows as `now`, after `before`, with the server's
 * time at `serverNow`: what it cheered already (`cheer`) stays that hand's; a 21 on the deal, once
 * every card shows, within `NATURAL_NEWS_MS` of the deal; or a 21 as a card more came to the same
 * hand. Anything else cheers nothing new.
 */
export function cheerAfter(
	cheer: Cheer | null,
	before: Held | null,
	now: Held | null,
	serverNow: number | null,
): Cheer | null {
	if (now === null || now.hidden > 0 || cheer?.hand === now.hand) return cheer;
	if (isTwoCardTwentyOne(now.cards)) {
		const fresh = serverNow !== null && serverNow - now.dealtAt <= NATURAL_NEWS_MS;
		return fresh ? { hand: now.hand, kind: 'natural' } : cheer;
	}
	const more = before !== null && before.hand === now.hand && count(now) > count(before);
	return more && twentyOneHandValue(now.cards).total === TWENTY_ONE_BEST
		? { hand: now.hand, kind: 'twentyOne' }
		: cheer;
}
