import { describe, expect, it } from 'vitest';
import { ownCategory } from './categories';

describe('ownCategory', () => {
	it('tells a player’s or the host’s own category by its id', () => {
		expect(ownCategory('player_1')).toBe(true);
		expect(ownCategory('custom_2')).toBe(true);
	});

	it('takes any other for one of the deck’s', () => {
		for (const id of ['animal', 'first_name', 'players_1', 'my_custom_1', ''])
			expect(ownCategory(id), id).toBe(false);
	});
});
