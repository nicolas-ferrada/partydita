// How 21's cards lie in a row, as the production client lays them out: side by side a little apart,
// or overlapping, everyone else's always and the player's own past four.
import { describe, expect, it } from 'vitest';
import { cardHeight, cardLeft, CARD_WIDTHS, overlaps, rowWidth } from './row';

describe('a card’s size', () => {
	it('is as the production client draws them: the player’s own, everyone else’s and the deck’s', () => {
		expect(CARD_WIDTHS).toEqual({ own: 60, others: 30, deck: 34 });
	});

	it('is 1.4 times as tall as wide, to the hundredth of a pixel', () => {
		expect(cardHeight(60)).toBe(84);
		expect(cardHeight(30)).toBe(42);
		expect(cardHeight(34)).toBe(47.6);
	});
});

describe('a row', () => {
	it('lays its cards side by side, 6 px apart', () => {
		expect([0, 1, 2, 3].map((index) => cardLeft(index, 60, false))).toEqual([0, 66, 132, 198]);
		expect(rowWidth(2, 60, false)).toBe(126);
		expect(rowWidth(4, 60, false)).toBe(258);
	});

	it('overlaps them, each showing 55 % of its width under the next, to the hundredth of a pixel', () => {
		expect([0, 1, 2, 3].map((index) => cardLeft(index, 30, true))).toEqual([0, 16.5, 33, 49.5]);
		expect(cardLeft(1, 60, true)).toBe(33);
		expect(cardLeft(3, 34, true)).toBe(56.1);
		expect(rowWidth(4, 30, true)).toBe(79.5);
		expect(rowWidth(5, 60, true)).toBe(192);
		expect(rowWidth(4, 34, true)).toBe(90.1);
	});

	it('takes no room without cards, and a card’s with one', () => {
		expect(rowWidth(0, 60, false)).toBe(0);
		expect(rowWidth(1, 60, false)).toBe(60);
		expect(rowWidth(1, 30, true)).toBe(30);
	});

	it('overlaps everyone else’s cards always, and the player’s own once they’re more than four', () => {
		for (const count of [1, 2, 5, 12]) expect(overlaps(count, false), String(count)).toBe(true);
		for (const count of [1, 2, 3, 4]) expect(overlaps(count, true), String(count)).toBe(false);
		for (const count of [5, 6, 11]) expect(overlaps(count, true), String(count)).toBe(true);
	});
});
