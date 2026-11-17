import type { Shop } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { gestureOffers } from './gestureOffers';

const shopOf = (coins: number, items: Shop['items']): Shop => ({ coins, items });

describe('gestureOffers', () => {
	it('offers the gestures the shop lists, in its order, and nothing else it sells', () => {
		const shop = shopOf(500, [
			{ item: 'gesture:cumbia', price: 100, wearable: false },
			{ item: 'accessory:tophat', price: 400, wearable: false },
			{ item: 'gesture:bow', price: 50, wearable: false },
		]);
		expect(gestureOffers(shop).map(({ gesture }) => gesture)).toEqual(['cumbia', 'bow']);
	});

	it('says which are the player’s, which their coins buy, and how many more coins the rest take', () => {
		const shop = shopOf(60, [
			{ item: 'gesture:bow', price: 50, wearable: true },
			{ item: 'gesture:cumbia', price: 100, wearable: false },
			{ item: 'gesture:wave', price: 60, wearable: false },
		]);
		expect(gestureOffers(shop)).toEqual([
			{ gesture: 'bow', item: 'gesture:bow', kind: 'yours' },
			{ gesture: 'cumbia', item: 'gesture:cumbia', kind: 'short', price: 100, missing: 40 },
			{ gesture: 'wave', item: 'gesture:wave', kind: 'buy', price: 60 },
		]);
	});

	it('says how else one is gotten, where it isn’t sold', () => {
		const shop = shopOf(0, [{ item: 'gesture:bow', rank: 'gold', wearable: false }]);
		expect(gestureOffers(shop)).toEqual([
			{ gesture: 'bow', item: 'gesture:bow', kind: 'earned', lock: { kind: 'rank', rank: 'gold' } },
		]);
	});

	it('offers none this app doesn’t draw, and none without a shop', () => {
		const shop = shopOf(100, [{ item: 'gesture:moonwalk', price: 10, wearable: false }]);
		expect(gestureOffers(shop)).toEqual([]);
		expect(gestureOffers(undefined)).toEqual([]);
	});
});
