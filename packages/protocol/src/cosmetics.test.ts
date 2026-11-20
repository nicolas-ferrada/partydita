import { describe, expect, it } from 'vitest';
import { CHARACTER_ACCESSORIES, CHARACTER_FREE_ACCESSORIES } from './characters';
import {
	BUY_ERROR_CODES,
	buyItem,
	canWear,
	characterItems,
	parseShop,
	shopItem,
	type Shop,
} from './cosmetics';
import { ProtocolError } from './parse';

const SHOP: Shop = {
	coins: 60,
	items: [
		{ item: 'accessory:straw', price: 100, wearable: true },
		{ item: 'accessory:tophat', price: 400, wearable: false },
		{ item: 'accessory:crown', rank: 'gold', wearable: false },
	],
};

describe('parseShop', () => {
	it('reads the coins, and each item with its price or its rank', () => {
		expect(parseShop(SHOP)).toEqual(SHOP);
	});

	it('reads an item a newer server gets another way, with neither, and ignores what it doesn’t know', () => {
		const newer = {
			coins: 0,
			items: [{ item: 'face:nose', wearable: false, season: 'winter' }],
		};
		expect(parseShop(newer)).toEqual({
			coins: 0,
			items: [{ item: 'face:nose', wearable: false }],
		});
	});

	it('refuses an off-shape answer', () => {
		const [line] = SHOP.items;
		const offShape = [
			{ ...SHOP, coins: undefined },
			{ ...SHOP, coins: '60' },
			{ ...SHOP, items: {} },
			{ ...SHOP, items: [{ ...line, item: undefined }] },
			{ ...SHOP, items: [{ ...line, wearable: 'yes' }] },
			{ ...SHOP, items: [{ ...line, price: '100' }] },
			{ ...SHOP, items: [{ ...line, rank: 5 }] },
		];
		for (const body of offShape) expect(() => parseShop(body)).toThrow(ProtocolError);
	});
});

describe('what a player may wear', () => {
	it('names a character’s parts as the shop does', () => {
		expect(characterItems({ body: 'pink', accessory: 'tophat', accent: 'dark' })).toEqual([
			'body:pink',
			'accessory:tophat',
			'accent:dark',
		]);
	});

	it('finds an item’s line, none for a free one', () => {
		expect(shopItem(SHOP, 'accessory:tophat')).toEqual(SHOP.items[1]);
		expect(shopItem(SHOP, 'accessory:beanie')).toBeUndefined();
		expect(shopItem(undefined, 'accessory:tophat')).toBeUndefined();
	});

	it('takes what the shop says, a free item always, and everything without a shop', () => {
		expect(canWear(SHOP, 'accessory:straw')).toBe(true);
		expect(canWear(SHOP, 'accessory:tophat')).toBe(false);
		expect(canWear(SHOP, 'accessory:crown')).toBe(false);
		expect(canWear(SHOP, 'body:pink')).toBe(true);
		expect(canWear(undefined, 'accessory:crown')).toBe(true);
	});

	it('lists the free accessories, as the contract does, among the accessories', () => {
		expect(CHARACTER_FREE_ACCESSORIES).toEqual(['none', 'beanie', 'cap', 'bow']);
		for (const free of CHARACTER_FREE_ACCESSORIES) expect(CHARACTER_ACCESSORIES).toContain(free);
	});
});

describe('buying', () => {
	it('posts the item to the player’s profile, with the session', () => {
		expect(buyItem('accessory:straw')).toEqual({
			method: 'POST',
			path: '/api/profile',
			session: 'required',
			body: { buy: 'accessory:straw' },
			parse: parseShop,
			errors: BUY_ERROR_CODES,
		});
		expect(BUY_ERROR_CODES).toEqual([
			'bad_item',
			'owned',
			'not_enough_coins',
			'try_again',
			'session_revoked',
			'too_many_changes',
		]);
	});
});

describe('the slots and the merit ways', () => {
	it('name a character’s slots as items, only those it wears', () => {
		expect(
			characterItems({
				body: 'pink',
				accessory: 'cap',
				accent: 'gold',
				face: 'nose',
				neck: 'none',
			}),
		).toEqual(['body:pink', 'accessory:cap', 'accent:gold', 'face:nose']);
	});

	it('read an achievement’s and an event’s items', () => {
		const shop = {
			coins: 0,
			items: [
				{ item: 'face:mask', achievement: 'chameleon', wearable: false },
				{ item: 'neck:medal', event: 'night_winner', wearable: false },
			],
		};
		expect(parseShop(shop)).toEqual(shop);
		expect(() => parseShop({ ...shop, items: [{ ...shop.items[0], achievement: 3 }] })).toThrow(
			ProtocolError,
		);
	});
});
