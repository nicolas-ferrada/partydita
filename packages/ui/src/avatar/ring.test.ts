// The ring a player's rank draws around their avatar: none for the first rank, each rank after it in
// its own colors, as wide as 9% of the avatar, never thinner than 2 px nor wider than 6.
import { RANKS } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { RANK_RINGS, ringOf } from './ring';

describe('ringOf', () => {
	it('draws none under level 5, then silver, gold, platinum and diamond', () => {
		expect(ringOf(1, 32)).toBeUndefined();
		expect(ringOf(4, 32)).toBeUndefined();
		expect(ringOf(5, 32)?.colors).toBe(RANK_RINGS.silver);
		expect(ringOf(9, 32)?.colors).toBe(RANK_RINGS.silver);
		expect(ringOf(10, 32)?.colors).toBe(RANK_RINGS.gold);
		expect(ringOf(15, 32)?.colors).toBe(RANK_RINGS.platinum);
		expect(ringOf(20, 32)?.colors).toBe(RANK_RINGS.diamond);
		expect(ringOf(87, 32)?.colors).toBe(RANK_RINGS.diamond);
	});

	it('draws none for a level nobody knows', () => {
		expect(ringOf(undefined, 32)).toBeUndefined();
	});

	it('gives every rank after the first a ring of its own, and the first none', () => {
		const [first, ...after] = RANKS.map(({ rank }) => rank);
		expect(first && RANK_RINGS[first]).toBeUndefined();
		expect(Object.keys(RANK_RINGS)).toEqual(after);
		expect(new Set(after.map((rank) => RANK_RINGS[rank])).size).toBe(after.length);
	});

	it('is as wide as 9% of the avatar, between 2 and 6 px', () => {
		expect(ringOf(20, 32)?.width).toBeCloseTo(2.88);
		expect(ringOf(20, 48)?.width).toBeCloseTo(4.32);
		expect(ringOf(20, 22)?.width).toBe(2);
		expect(ringOf(20, 64)?.width).toBeCloseTo(5.76);
		expect(ringOf(20, 72)?.width).toBe(6);
	});
});
