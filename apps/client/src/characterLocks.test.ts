import type { Shop } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { earnedLine, lockOf, lockWords } from './characterLocks';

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
	});

	it('words them for screen readers, and in a sentence at the foot', () => {
		const event = { kind: 'event', event: 'holiday_night' } as const;
		expect(lockWords(i18n as never, event)).toBe('account.itemEvent.holiday_night');
		expect(earnedLine(i18n as never, event)).toBe('account.eventGives.holiday_night');
		const achievement = { kind: 'achievement', achievement: 'detective' } as const;
		expect(lockWords(i18n as never, achievement)).toContain('account.itemAchievement');
		expect(earnedLine(i18n as never, achievement)).toContain('account.achievementEarns');
		const rank = { kind: 'rank', rank: 'gold' } as const;
		expect(lockWords(i18n as never, rank)).toContain('account.itemRank');
		expect(earnedLine(i18n as never, rank)).toContain('account.rankEarns');
		expect(earnedLine(i18n as never, { kind: 'closed' })).toBe('account.notSold');
	});
});
