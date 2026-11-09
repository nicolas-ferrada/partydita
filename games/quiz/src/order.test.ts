import { describe, expect, it } from 'vitest';
import { optionOrder } from './order';

describe('optionOrder', () => {
	// Each player's order of a question's four options, as the production client computes it: by
	// place on screen, the option's index in the server's order.
	const VECTORS = [
		['ana', 0, [2, 1, 0, 3]],
		['ana', 2, [2, 0, 3, 1]],
		['ana', 3, [1, 3, 2, 0]],
		['beto', 2, [1, 0, 2, 3]],
		['caro', 0, [1, 0, 2, 3]],
		['dani', 3, [0, 3, 1, 2]],
		['@publico', 2, [3, 0, 2, 1]],
		['u_ana', 0, [3, 1, 2, 0]],
		['p-beto', 3, [1, 0, 3, 2]],
		['5b0f3c2e-8d1a-4f6b-9c3e-2a7d5e1f0b94', 0, [3, 2, 0, 1]],
		['5b0f3c2e-8d1a-4f6b-9c3e-2a7d5e1f0b94', 19, [2, 0, 3, 1]],
	] as const;

	it('is the production client’s, for each player and question', () => {
		for (const [player, index, order] of VECTORS) {
			expect(optionOrder(player, index, 4), `${player}:${index}`).toEqual(order);
		}
	});

	it('reads an id by its UTF-16 units, as the production client does, accents and emoji too', () => {
		expect(optionOrder('ñandú', 2, 4)).toEqual([3, 2, 1, 0]);
		expect(optionOrder('😀x', 1, 4)).toEqual([2, 3, 1, 0]);
	});

	it('places every option once, and the same each time it’s asked', () => {
		for (const [player, index] of VECTORS) {
			const order = optionOrder(player, index, 4);
			expect([...order].sort(), `${player}:${index}`).toEqual([0, 1, 2, 3]);
			expect(optionOrder(player, index, 4)).toEqual(order);
		}
	});

	it('places as many options as the question has', () => {
		expect(optionOrder('ana', 0, 1)).toEqual([0]);
		expect(optionOrder('ana', 0, 0)).toEqual([]);
		expect([...optionOrder('ana', 0, 6)].sort()).toEqual([0, 1, 2, 3, 4, 5]);
	});
});
