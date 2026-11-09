// What a screen reader hears of 21's cards, and the totals the screen shows, in English and in
// Spanish: each card by its rank and suit, a row with its total once every card shows, and a soft
// hand's two totals, as the production client says them.
import { TWENTY_ONE_RANKS, TWENTY_ONE_SUITS, type TwentyOneCard } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { translatorOf } from './fixtures';
import { cardName, rowLabel, totalText } from './labels';
import { en } from './texts/en';
import { es } from './texts/es';

const english = translatorOf(en);
const spanish = translatorOf(es);

describe('a card’s name', () => {
	it('says a number as its digits, and its suit', () => {
		expect(cardName(english, '5S')).toBe('5 of spades');
		expect(cardName(english, '10H')).toBe('10 of hearts');
		expect(cardName(spanish, '10H')).toBe(
			es.card.replace('{rank}', '10').replace('{suit}', es['suit.H']),
		);
	});

	it('says an ace, a jack, a queen and a king in words', () => {
		expect(cardName(english, 'AH')).toBe('Ace of hearts');
		expect(cardName(english, 'JD')).toBe('Jack of diamonds');
		expect(cardName(english, 'QC')).toBe('Queen of clubs');
		expect(cardName(english, 'KS')).toBe('King of spades');
		expect(cardName(spanish, 'QC')).toBe(
			es.card.replace('{rank}', es['rank.Q']).replace('{suit}', es['suit.C']),
		);
	});

	it('names every card of the deck in both languages, each its own', () => {
		for (const t of [english, spanish]) {
			const names = TWENTY_ONE_RANKS.flatMap((rank) =>
				TWENTY_ONE_SUITS.map((suit) => cardName(t, `${rank}${suit}`)),
			);
			expect(new Set(names).size).toBe(52);
			for (const name of names) expect(name).not.toMatch(/[{}]/);
		}
	});
});

describe('a hand’s total', () => {
	it('says what the hand counts', () => {
		expect(totalText(english, ['5S', '6H'])).toBe('11');
		expect(totalText(english, ['KD', 'QH', '5C'])).toBe('25');
	});

	it('says both totals of a soft hand, short of 21', () => {
		expect(totalText(english, ['AH', '6S'])).toBe('7 / 17');
		expect(totalText(spanish, ['AH', '6S'])).toBe(
			es['hand.soft'].replace('{low}', '7').replace('{high}', '17'),
		);
		expect(totalText(english, ['AS', 'AH'])).toBe('2 / 12');
	});

	it('says one total for a soft 21, and where an ace can only count 1', () => {
		expect(totalText(english, ['AS', 'KH'])).toBe('21');
		expect(totalText(english, ['AS', '6H', '10D'])).toBe('17');
	});
});

describe('a row’s label', () => {
	it('names every card, then the row’s total, once every card shows', () => {
		expect(rowLabel(english, ['5S', '6H'])).toBe('5 of spades, 6 of hearts: 11');
		expect(rowLabel(english, ['AH', '7S'])).toBe('Ace of hearts, 7 of spades: 8 / 18');
		const cards = [cardName(spanish, '5S'), cardName(spanish, '6H')].join(', ');
		expect(rowLabel(spanish, ['5S', '6H'])).toBe(
			es['card.row'].replace('{cards}', cards).replace('{total}', '11'),
		);
	});

	it('names each card face down, with no total while any is', () => {
		expect(rowLabel(english, ['QC'], 1)).toBe('Queen of clubs, face-down card');
		expect(rowLabel(english, ['9S'], 2)).toBe('9 of spades, face-down card, face-down card');
		expect(rowLabel(spanish, ['QC'], 1)).toBe(
			[cardName(spanish, 'QC'), es['card.hidden']].join(', '),
		);
	});

	it('says no total for a row with a card face down, whatever the rest counts', () => {
		const shown: TwentyOneCard[] = ['KD', 'QH'];
		expect(rowLabel(english, shown, 1)).not.toContain('20');
		expect(rowLabel(english, shown, 0)).toContain(': 20');
	});
});
