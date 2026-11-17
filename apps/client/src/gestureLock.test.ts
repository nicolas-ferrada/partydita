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
	it('sells one the shop sells that the player doesn’t own, with nothing missing where their coins pay for it', () => {
		expect(gestureLock(shopOf(false), 'bow')).toEqual({
			kind: 'sold',
			item: 'gesture:bow',
			price: 50,
			missing: 0,
		});
		expect(gestureLock(shopOf(false, 50), 'bow')).toMatchObject({ missing: 0 });
	});

	it('says how many more coins one takes, where they don’t', () => {
		expect(gestureLock(shopOf(false), 'cumbia')).toEqual({
			kind: 'sold',
			item: 'gesture:cumbia',
			price: 100,
			missing: 40,
		});
		expect(gestureLock(shopOf(false, 49), 'bow')).toMatchObject({ missing: 1 });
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
