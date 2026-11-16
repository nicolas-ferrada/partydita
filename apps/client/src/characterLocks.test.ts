import type { Character, Shop } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { lockOf, wayTo } from './characterLocks';

const SHOP: Shop = {
	coins: 150,
	items: [
		{ item: 'accessory:straw', price: 100, wearable: false },
		{ item: 'accessory:flower', price: 100, wearable: true },
		{ item: 'accessory:tophat', price: 400, wearable: false },
		{ item: 'accessory:crown', rank: 'gold', wearable: false },
		{ item: 'accessory:wand', rank: 'mythic', wearable: false },
		{ item: 'accent:gold', wearable: false },
	],
};

const wearing = (accessory: Character['accessory']): Character => ({
	body: 'pink',
	accessory,
	accent: 'white',
});

describe('lockOf', () => {
	it('says an item’s price or its rank, while the player can’t wear it', () => {
		expect(lockOf(SHOP, 'accessory:straw')).toEqual({ kind: 'price', price: 100 });
		expect(lockOf(SHOP, 'accessory:crown')).toEqual({ kind: 'rank', rank: 'gold' });
	});

	it('has none for what the player may wear: bought, free, or without a shop', () => {
		expect(lockOf(SHOP, 'accessory:flower')).toBeUndefined();
		expect(lockOf(SHOP, 'accessory:beanie')).toBeUndefined();
		expect(lockOf(undefined, 'accessory:crown')).toBeUndefined();
	});

	it('keeps one gotten a way it doesn’t know locked, as a rank it doesn’t know', () => {
		expect(lockOf(SHOP, 'accent:gold')).toEqual({ kind: 'closed' });
		expect(lockOf(SHOP, 'accessory:wand')).toEqual({ kind: 'closed' });
	});
});

describe('wayTo', () => {
	it('has none while the character wears only what the player may', () => {
		expect(wayTo(SHOP, wearing('flower'))).toBeUndefined();
		expect(wayTo(SHOP, wearing('none'))).toBeUndefined();
		expect(wayTo(undefined, wearing('crown'))).toBeUndefined();
	});

	it('buys what the coins pay for, or says how many more it takes', () => {
		expect(wayTo(SHOP, wearing('straw'))).toEqual({
			kind: 'buy',
			item: 'accessory:straw',
			price: 100,
		});
		expect(wayTo(SHOP, wearing('tophat'))).toEqual({ kind: 'short', missing: 250 });
		expect(wayTo({ ...SHOP, coins: 100 }, wearing('straw'))).toMatchObject({ kind: 'buy' });
	});

	it('names the rank that earns it, or none it knows', () => {
		expect(wayTo(SHOP, wearing('crown'))).toEqual({ kind: 'rank', rank: 'gold' });
		const gold: Shop = { ...SHOP, items: [{ item: 'accent:white', wearable: false }] };
		expect(wayTo(gold, wearing('none'))).toEqual({ kind: 'closed' });
	});
});
