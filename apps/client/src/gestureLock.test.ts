import type { Shop } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { gestureLock } from './gestureLock';

const shopOf = (bow: boolean, coins = 60): Shop => ({
	coins,
	items: [
		{ item: 'accessory:tophat', price: 400, wearable: false },
		{ item: 'gesture:bow', price: 50, wearable: bow },
		{ item: 'gesture:cumbia', price: 100, wearable: false },
	],
});

describe('gestureLock', () => {
	it('marks one the shop sells that the player doesn’t own by its price, whatever their coins', () => {
		expect(gestureLock(shopOf(false), 'bow')).toEqual({ kind: 'sold', price: 50 });
		expect(gestureLock(shopOf(false), 'cumbia')).toEqual({ kind: 'sold', price: 100 });
		expect(gestureLock(shopOf(false, 0), 'cumbia')).toEqual({ kind: 'sold', price: 100 });
	});

	it('locks none the player owns, none the shop doesn’t list, and none without a shop', () => {
		expect(gestureLock(shopOf(true), 'bow')).toBeUndefined();
		expect(gestureLock(shopOf(false), 'wave')).toBeUndefined();
		expect(gestureLock(undefined, 'cumbia')).toBeUndefined();
	});

	it('locks one gotten another way, with nothing to buy', () => {
		const shop: Shop = {
			coins: 1000,
			items: [{ item: 'gesture:bow', rank: 'gold', wearable: false }],
		};
		expect(gestureLock(shop, 'bow')).toEqual({ kind: 'earned' });
	});
});
