import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import type { TwentyOneCard } from './twentyOneCards';
import { readTwentyOnePrivate } from './twentyOnePrivate';

/** The contract's example: the player's two cards in hand 3, still open. */
const open = { hand: 3, cards: ['9S', '7D'], done: false };

describe('readTwentyOnePrivate', () => {
	it('reads each private view the contract lists', () => {
		const views = [
			open,
			{ hand: 3, cards: ['9S', '7D', '4H'], done: true },
			{ hand: 1, cards: ['AS', 'KH'], done: true },
			{ hand: 3, cards: ['KD', 'QH', '5S'], done: true },
			null,
		];
		for (const view of views) expect(readTwentyOnePrivate(view)).toEqual(view);
	});

	it('reads one of another hand as it came, for the screen to tell', () => {
		const earlier = { hand: 2, cards: ['10C', '8D'], done: true };
		expect(readTwentyOnePrivate(earlier)).toEqual(earlier);
	});

	it('narrows the player’s cards', () => {
		const view = readTwentyOnePrivate(open);
		if (view === null) throw new Error('an open hand should read as one');
		const first: TwentyOneCard | undefined = view.cards[0];
		expect(first).toBe('9S');
	});

	it('leaves out fields it doesn’t know', () => {
		expect(readTwentyOnePrivate({ ...open, total: 16 })).toEqual(open);
	});

	it('refuses an off-shape private view, saying where, never what', () => {
		const offShape = [
			undefined,
			1,
			'9S',
			['9S', '7D'],
			{ cards: open.cards, done: false },
			{ ...open, hand: '3' },
			{ ...open, cards: undefined },
			{ ...open, cards: '9S 7D' },
			{ ...open, cards: ['9S', '1D'] },
			{ ...open, cards: ['9S', '7d'] },
			{ ...open, done: undefined },
			{ ...open, done: 'false' },
		];
		for (const view of offShape) {
			expect(() => readTwentyOnePrivate(view), JSON.stringify(view)).toThrow(ProtocolError);
		}
		expect(() => readTwentyOnePrivate({ ...open, cards: ['9S', '1D'] })).toThrow(
			/^private\.cards\[1\]: expected a card: a rank, then a suit$/,
		);
	});
});
