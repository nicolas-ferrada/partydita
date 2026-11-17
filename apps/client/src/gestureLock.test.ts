import type { Shop } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { gestureLock } from './gestureLock';

const shopOf = (bow: boolean): Shop => ({
	coins: 60,
	items: [
		{ item: 'accessory:tophat', price: 400, wearable: false },
		{ item: 'gesture:bow', price: 50, wearable: bow },
		{ item: 'gesture:cumbia', price: 100, wearable: false },
	],
});

describe('gestureLock', () => {
	it('locks a gesture the shop sells that the player doesn’t own, with its price', () => {
		expect(gestureLock(shopOf(false), 'bow')).toEqual({ price: 50 });
		expect(gestureLock(shopOf(false), 'cumbia')).toEqual({ price: 100 });
	});

	it('locks none the player owns, none the shop doesn’t list, and none without a shop', () => {
		expect(gestureLock(shopOf(true), 'bow')).toBeUndefined();
		expect(gestureLock(shopOf(false), 'wave')).toBeUndefined();
		expect(gestureLock(undefined, 'cumbia')).toBeUndefined();
	});

	it('locks one gotten another way, with no price', () => {
		const shop: Shop = {
			coins: 0,
			items: [{ item: 'gesture:bow', rank: 'gold', wearable: false }],
		};
		expect(gestureLock(shop, 'bow')).toEqual({});
	});
});
