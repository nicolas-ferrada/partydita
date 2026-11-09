// 21's cards as the server's API writes them, and a hand's value from the card values it documents,
// for the screen to say: the total, whether an ace counts 11 in it, and a 21 on the deal. The
// server decides every outcome and point, and the views say them.
import { ProtocolError, type Reader } from './parse';

/** A card's ranks, as the server's API writes them. */
export const TWENTY_ONE_RANKS = [
	'A',
	'2',
	'3',
	'4',
	'5',
	'6',
	'7',
	'8',
	'9',
	'10',
	'J',
	'Q',
	'K',
] as const;

export type TwentyOneRank = (typeof TWENTY_ONE_RANKS)[number];

/** A card's suits, as the server's API writes them: spades, hearts, diamonds and clubs. */
export const TWENTY_ONE_SUITS = ['S', 'H', 'D', 'C'] as const;

export type TwentyOneSuit = (typeof TWENTY_ONE_SUITS)[number];

/**
 * A card: its rank, then its suit, such as `AS`, `10H` or `KD`. The cards come from a shoe of
 * several decks, so the same card may show more than once.
 */
export type TwentyOneCard = `${TwentyOneRank}${TwentyOneSuit}`;

const RANKS: readonly string[] = TWENTY_ONE_RANKS;
const SUITS: readonly string[] = TWENTY_ONE_SUITS;

/** A card in the shape the server's API documents, so that the screen never draws one off it. */
export const twentyOneCard: Reader<TwentyOneCard> = (value, at) => {
	if (
		typeof value !== 'string' ||
		!RANKS.includes(value.slice(0, -1)) ||
		!SUITS.includes(value.slice(-1))
	) {
		throw new ProtocolError(at, 'a card: a rank, then a suit');
	}
	return value as TwentyOneCard;
};

export function twentyOneCardRank(card: TwentyOneCard): TwentyOneRank {
	return card.slice(0, -1) as TwentyOneRank;
}

export function twentyOneCardSuit(card: TwentyOneCard): TwentyOneSuit {
	return card.slice(-1) as TwentyOneSuit;
}

/** The best a hand may reach, and the most it may without going over. */
export const TWENTY_ONE_BEST = 21;

/** An ace counts `low`, or `high` where that doesn't take the hand over `TWENTY_ONE_BEST`. */
const ACE = { low: 1, high: 11 } as const;

/** What a jack, a queen or a king counts. */
const FACE = 10;

function cardValue(card: TwentyOneCard): number {
	const rank = twentyOneCardRank(card);
	if (rank === 'A') return ACE.low;
	if (rank === 'J' || rank === 'Q' || rank === 'K') return FACE;
	return Number(rank);
}

/** A hand's value, as the screen says it. */
export interface TwentyOneHandValue {
	/** What the hand counts, an ace counting 11 where that doesn't take it over 21. */
	readonly total: number;
	/** What it counts with every ace counting 1: less than `total` only in a soft hand. */
	readonly low: number;
	/** An ace counts 11 in it. */
	readonly soft: boolean;
}

/**
 * A hand's value, from the card values the server's API documents: an ace counts 1 or 11,
 * whichever is best without going over 21, a jack, a queen or a king 10, and the rest their number.
 * Two aces would make 22 as 11 each, so one counts 11 at most.
 */
export function twentyOneHandValue(cards: readonly TwentyOneCard[]): TwentyOneHandValue {
	let low = 0;
	for (const card of cards) low += cardValue(card);
	const ace = cards.some((card) => twentyOneCardRank(card) === 'A');
	const high = low + ACE.high - ACE.low;
	if (ace && high <= TWENTY_ONE_BEST) return { total: high, low, soft: true };
	return { total: low, low, soft: false };
}

/** Two cards making 21: a hand dealt that way is done from the deal. */
export function isTwoCardTwentyOne(cards: readonly TwentyOneCard[]): boolean {
	return cards.length === 2 && twentyOneHandValue(cards).total === TWENTY_ONE_BEST;
}
