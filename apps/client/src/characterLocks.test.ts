import type { Character, Shop } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { earnedLine, lockLabel, lockOf, lockWords, wayTo } from './characterLocks';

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

	it('buys a piece of the face, the neck or the pattern as one of the head', () => {
		const slots: Shop = {
			coins: 150,
			items: [
				{ item: 'face:glasses', price: 100, wearable: false },
				{ item: 'neck:poncho', price: 100, wearable: true },
				{ item: 'pattern:dots', price: 200, wearable: false },
			],
		};
		const bare = wearing('none');
		expect(wayTo(slots, { ...bare, face: 'glasses' })).toEqual({
			kind: 'buy',
			item: 'face:glasses',
			price: 100,
		});
		expect(wayTo(slots, { ...bare, neck: 'poncho' })).toBeUndefined();
		expect(wayTo(slots, { ...bare, neck: 'poncho', pattern: 'dots' })).toEqual({
			kind: 'short',
			missing: 50,
		});
		// The head's first, then the slots in the key's order.
		expect(
			wayTo(
				{ ...slots, items: [...SHOP.items, ...slots.items] },
				{
					...wearing('straw'),
					face: 'glasses',
				},
			),
		).toMatchObject({ item: 'accessory:straw' });
		expect(wayTo(slots, { ...bare, face: 'glasses', pattern: 'dots' })).toMatchObject({
			item: 'face:glasses',
		});
	});

	it('names the rank that earns it, or none it knows', () => {
		expect(wayTo(SHOP, wearing('crown'))).toEqual({ kind: 'rank', rank: 'gold' });
		const gold: Shop = { ...SHOP, items: [{ item: 'accent:white', wearable: false }] };
		expect(wayTo(gold, wearing('none'))).toEqual({ kind: 'closed' });
	});
});

describe('an achievement’s and an event’s locks', () => {
	const MERIT: Shop = {
		coins: 0,
		items: [
			{ item: 'accessory:detective', achievement: 'detective', wearable: false },
			{ item: 'accessory:santa', event: 'holiday_night', wearable: false },
			{ item: 'face:mask', achievement: 'no_such_one', wearable: false },
		],
	};
	const i18n = {
		t: (key: string, values?: Record<string, unknown>) =>
			`${key}${values ? JSON.stringify(values) : ''}`,
	};

	it('says which achievement or event, and keeps one it doesn’t know locked', () => {
		expect(lockOf(MERIT, 'accessory:detective')).toEqual({
			kind: 'achievement',
			achievement: 'detective',
		});
		expect(lockOf(MERIT, 'accessory:santa')).toEqual({ kind: 'event', event: 'holiday_night' });
		expect(lockOf(MERIT, 'face:mask')).toEqual({ kind: 'closed' });
		expect(wayTo(MERIT, wearing('detective'))).toEqual({
			kind: 'achievement',
			achievement: 'detective',
		});
	});

	it('words them for the eyes, for screen readers and in "Save"’s place', () => {
		const event = { kind: 'event', event: 'holiday_night' } as const;
		expect(lockLabel(i18n as never, event)).toBe('account.eventShort.holiday_night');
		expect(lockWords(i18n as never, event)).toBe('account.itemEvent.holiday_night');
		expect(earnedLine(i18n as never, event)).toBe('account.eventGives.holiday_night');
		const achievement = { kind: 'achievement', achievement: 'detective' } as const;
		expect(lockWords(i18n as never, achievement)).toContain('account.itemAchievement');
		expect(earnedLine(i18n as never, achievement)).toContain('account.achievementEarns');
		expect(earnedLine(i18n as never, { kind: 'closed' })).toBe('account.notSold');
	});
});
