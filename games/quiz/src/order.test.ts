// The order each player sees a question's options in, as the production client shuffles them: its
// own orders for given players and questions, the same every time, and another for another player.
import { describe, expect, it } from 'vitest';
import { displayOrder } from './order';

describe('displayOrder', () => {
	it('orders the options as the production client does, for each player and question', () => {
		const orders: readonly [string, number, readonly number[]][] = [
			['ana', 0, [2, 1, 0, 3]],
			['ana', 2, [2, 0, 3, 1]],
			['ana', 3, [1, 3, 2, 0]],
			['beto', 2, [1, 0, 2, 3]],
			['caro', 0, [1, 0, 2, 3]],
			['dani', 3, [0, 3, 1, 2]],
			['@publico', 2, [3, 0, 2, 1]],
			['u_ana', 0, [3, 1, 2, 0]],
			['ñandú', 2, [3, 2, 1, 0]],
		];
		for (const [player, index, order] of orders) {
			expect(displayOrder(player, index, 4), `${player} ${index}`).toEqual(order);
		}
	});

	it('puts every option somewhere, once, whatever their count', () => {
		for (const count of [0, 1, 2, 3, 4, 5]) {
			expect([...displayOrder('ana', 7, count)].sort((a, b) => a - b)).toEqual(
				Array.from({ length: count }, (_, i) => i),
			);
		}
	});

	it('gives the same player the same order for the same question, and another to another', () => {
		expect(displayOrder('ana', 5, 4)).toEqual(displayOrder('ana', 5, 4));
		const players = ['ana', 'beto', 'caro', 'dani', 'eli', 'fede'];
		const orders = new Set(players.map((player) => displayOrder(player, 5, 4).join()));
		expect(orders.size).toBeGreaterThan(1);
	});
});
