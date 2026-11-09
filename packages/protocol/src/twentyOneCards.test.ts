import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import {
	isTwoCardTwentyOne,
	TWENTY_ONE_BEST,
	TWENTY_ONE_RANKS,
	TWENTY_ONE_SUITS,
	twentyOneCard,
	twentyOneCardRank,
	twentyOneCardSuit,
	twentyOneHandValue,
	type TwentyOneCard,
} from './twentyOneCards';

/** Every card a deck holds, rank by rank. */
const DECK: TwentyOneCard[] = TWENTY_ONE_RANKS.flatMap((rank) =>
	TWENTY_ONE_SUITS.map((suit): TwentyOneCard => `${rank}${suit}`),
);

describe('21’s cards', () => {
	it('are the contract’s ranks and suits', () => {
		expect(TWENTY_ONE_RANKS).toEqual([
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
		]);
		expect(TWENTY_ONE_SUITS).toEqual(['S', 'H', 'D', 'C']);
		expect(DECK).toHaveLength(52);
	});

	it('read each card a deck holds, as the contract writes them', () => {
		for (const card of DECK) expect(twentyOneCard(card, 'card')).toBe(card);
		for (const card of ['AS', '10H', 'KD', '2C']) expect(twentyOneCard(card, 'card')).toBe(card);
	});

	it('refuse a card off the contract’s shape, saying where, never what', () => {
		const offShape = [
			'',
			'A',
			'S',
			'10',
			'1S',
			'0S',
			'11H',
			'TS',
			'AX',
			'as',
			'kd',
			'AS ',
			' AS',
			'A S',
			'SA',
			'AA',
			'10HH',
			'🂡',
			10,
			null,
			undefined,
			['AS'],
			{ rank: 'A', suit: 'S' },
		];
		for (const card of offShape) {
			expect(() => twentyOneCard(card, 'cards[0]'), JSON.stringify(card)).toThrow(ProtocolError);
		}
		expect(() => twentyOneCard('11H', 'hands.*.cards[0]')).toThrow(
			/^hands\.\*\.cards\[0\]: expected a card: a rank, then a suit$/,
		);
	});

	it('tell each card’s rank and suit', () => {
		expect(twentyOneCardRank('AS')).toBe('A');
		expect(twentyOneCardSuit('AS')).toBe('S');
		expect(twentyOneCardRank('10H')).toBe('10');
		expect(twentyOneCardSuit('10H')).toBe('H');
		for (const rank of TWENTY_ONE_RANKS) {
			for (const suit of TWENTY_ONE_SUITS) {
				expect(twentyOneCardRank(`${rank}${suit}`)).toBe(rank);
				expect(twentyOneCardSuit(`${rank}${suit}`)).toBe(suit);
			}
		}
	});
});

describe('twentyOneHandValue', () => {
	it('counts each card as the contract does: an ace 1 or 11, the faces 10, the rest their number', () => {
		const alone = (card: TwentyOneCard) => twentyOneHandValue([card]).total;
		expect(TWENTY_ONE_BEST).toBe(21);
		expect(twentyOneHandValue(['AS'])).toEqual({ total: 11, low: 1, soft: true });
		for (const [card, value] of [
			['2H', 2],
			['3D', 3],
			['4C', 4],
			['5S', 5],
			['6H', 6],
			['7D', 7],
			['8C', 8],
			['9S', 9],
			['10H', 10],
			['JD', 10],
			['QC', 10],
			['KS', 10],
		] as const) {
			expect(twentyOneHandValue([card]), card).toEqual({ total: value, low: value, soft: false });
			expect(alone(card)).toBe(value);
		}
	});

	it('adds up a hard hand, with no ace or with every ace counting 1', () => {
		expect(twentyOneHandValue(['10D', '7S'])).toEqual({ total: 17, low: 17, soft: false });
		expect(twentyOneHandValue(['KD', 'QH'])).toEqual({ total: 20, low: 20, soft: false });
		expect(twentyOneHandValue(['AS', '6H', '10D'])).toEqual({ total: 17, low: 17, soft: false });
		expect(twentyOneHandValue(['9S', '7D', '4H'])).toEqual({ total: 20, low: 20, soft: false });
	});

	it('counts an ace 11 where the hand doesn’t go over, which makes it soft', () => {
		expect(twentyOneHandValue(['AS', '5H'])).toEqual({ total: 16, low: 6, soft: true });
		expect(twentyOneHandValue(['AS', 'KH'])).toEqual({ total: 21, low: 11, soft: true });
		expect(twentyOneHandValue(['2C', 'AD', '3S'])).toEqual({ total: 16, low: 6, soft: true });
	});

	it('counts one ace 11 at most, among several', () => {
		expect(twentyOneHandValue(['AS', 'AH'])).toEqual({ total: 12, low: 2, soft: true });
		expect(twentyOneHandValue(['AS', 'AH', 'AD'])).toEqual({ total: 13, low: 3, soft: true });
		expect(twentyOneHandValue(['AS', 'AH', 'AD', 'AC'])).toEqual({
			total: 14,
			low: 4,
			soft: true,
		});
		expect(twentyOneHandValue(['AS', 'AH', '9D'])).toEqual({ total: 21, low: 11, soft: true });
		expect(twentyOneHandValue(['AS', 'AH', 'KD'])).toEqual({ total: 12, low: 12, soft: false });
		expect(twentyOneHandValue(['AS', 'AH', 'AD', 'AC', '7S'])).toEqual({
			total: 21,
			low: 11,
			soft: true,
		});
		expect(twentyOneHandValue(['AS', 'AH', 'AD', 'AC', '8S'])).toEqual({
			total: 12,
			low: 12,
			soft: false,
		});
	});

	it('reaches 21 with three cards or more, the same as with two', () => {
		expect(twentyOneHandValue(['7S', '7H', '7D'])).toEqual({ total: 21, low: 21, soft: false });
		expect(twentyOneHandValue(['5S', '6H', 'KD'])).toEqual({ total: 21, low: 21, soft: false });
		expect(twentyOneHandValue(['KD', 'QH', 'AS'])).toEqual({ total: 21, low: 21, soft: false });
	});

	it('goes over 21, an ace counting 1 then', () => {
		expect(twentyOneHandValue(['KD', 'QH', '5S'])).toEqual({ total: 25, low: 25, soft: false });
		expect(twentyOneHandValue(['AS', 'KD', 'QH', '2C'])).toEqual({
			total: 23,
			low: 23,
			soft: false,
		});
		expect(twentyOneHandValue(['KD', 'QH', 'JS']).total).toBeGreaterThan(TWENTY_ONE_BEST);
	});

	it('adds up the contract’s examples', () => {
		expect(twentyOneHandValue(['9S', '7D']).total).toBe(16);
		expect(twentyOneHandValue(['9S', '7D', '4H']).total).toBe(20);
	});

	it('is nothing for no cards', () => {
		expect(twentyOneHandValue([])).toEqual({ total: 0, low: 0, soft: false });
	});
});

describe('isTwoCardTwentyOne', () => {
	it('tells two cards making 21, a hand done from the deal', () => {
		for (const cards of [
			['10D', 'AC'],
			['AS', 'KH'],
			['JD', 'AS'],
			['AH', 'QC'],
		] as const) {
			expect(isTwoCardTwentyOne(cards), cards.join(' ')).toBe(true);
		}
	});

	it('is false for a 21 of three cards or more, and for two cards under 21', () => {
		const others: readonly (readonly TwentyOneCard[])[] = [
			['7S', '7H', '7D'],
			['AS', 'AH', '9D'],
			['5S', '6H', 'KD'],
			['10D', '9C'],
			['AS', 'AH'],
			['AS', '9H'],
			['AS'],
			[],
		];
		for (const cards of others) expect(isTwoCardTwentyOne(cards), cards.join(' ')).toBe(false);
	});
});
