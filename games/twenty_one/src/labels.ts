// What a screen reader hears of 21's cards, and the totals the screen shows, as the production client
// says them: each card by its rank and suit, a row of them with its total once every card shows, and
// a soft hand's two totals while it's played; once it settled, the one total it settled with. The
// total is the hand's value, from the protocol: shown, never decided.
import type { GameTranslate } from '@partydita/game-kit';
import {
	TWENTY_ONE_BEST,
	twentyOneCardRank,
	twentyOneCardSuit,
	twentyOneHandValue,
	type TwentyOneCard,
} from '@partydita/protocol';
import type { en } from './texts/en';

type Translate = GameTranslate<typeof en>;

/** The ranks said in words; the rest are said as their digits. */
const WORDED = { A: 'rank.A', J: 'rank.J', Q: 'rank.Q', K: 'rank.K' } as const;

/** A card's name: "Ace of hearts", "10 of spades". */
export function cardName(t: Translate, card: TwentyOneCard): string {
	const rank = twentyOneCardRank(card);
	const suit = `suit.${twentyOneCardSuit(card)}` as const;
	return t('card', {
		rank: rank in WORDED ? t(WORDED[rank as keyof typeof WORDED]) : rank,
		suit: t(suit),
	});
}

/**
 * A hand's total, as the screen says it: "17", or, while it's played, a soft hand's two short of 21,
 * as "7 / 17". Once the hand `settled`, nothing more can come to it, so it says the one total it
 * settled with.
 */
export function totalText(t: Translate, cards: readonly TwentyOneCard[], settled = false): string {
	const { total, low, soft } = twentyOneHandValue(cards);
	return soft && !settled && total !== TWENTY_ONE_BEST
		? t('hand.soft', { low, high: total })
		: String(total);
}

/**
 * What a row's end says its cards face up are worth: nothing with none; while any lies face down,
 * what those face up are worth, a soft one's two, even once the hand `settled`, since an ace face up
 * may count 1 in it; else the hand's total, as `totalText` says it.
 */
export function rowTotal(
	t: Translate,
	cards: readonly TwentyOneCard[],
	hidden: number,
	settled: boolean,
): string {
	if (cards.length === 0) return '';
	return totalText(t, cards, settled && hidden === 0);
}

/**
 * A row of cards as a screen reader hears it: those face up by their names, then each face down, and
 * the row's total only where none is face down, since the rest's would mislead, as `totalText` says
 * it once the hand `settled`.
 */
export function rowLabel(
	t: Translate,
	cards: readonly TwentyOneCard[],
	hidden = 0,
	settled = false,
): string {
	const names = [
		...cards.map((card) => cardName(t, card)),
		...Array.from({ length: hidden }, () => t('card.hidden')),
	].join(', ');
	return hidden > 0 ? names : t('card.row', { cards: names, total: totalText(t, cards, settled) });
}
