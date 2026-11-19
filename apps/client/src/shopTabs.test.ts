import { LOCALES, translator } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { PIECES } from './characterChoices';
import { nextTab, SHOP_TABS, TAB_TITLES } from './shopTabs';

describe('the Shop’s tabs', () => {
	it('are the colors, each piece in the picker’s order, then the gestures', () => {
		expect(SHOP_TABS).toEqual(['colors', ...PIECES, 'gestures']);
	});

	it.each(LOCALES)('each has a title in %s', (locale) => {
		const t = translator(locale);
		const titles = SHOP_TABS.map((tab) => t(TAB_TITLES[tab]));
		expect(titles.every((title) => title.trim() !== '')).toBe(true);
		expect(new Set(titles).size).toBe(SHOP_TABS.length);
	});
});

describe('nextTab', () => {
	it('goes to the next tab, and with -1 to the one before', () => {
		expect(nextTab('colors', 1)).toBe('accessory');
		expect(nextTab('neck', 1)).toBe('pattern');
		expect(nextTab('gestures', -1)).toBe('pattern');
		expect(nextTab('accessory', -1)).toBe('colors');
	});

	it('goes round the ends', () => {
		expect(nextTab('gestures', 1)).toBe('colors');
		expect(nextTab('colors', -1)).toBe('gestures');
	});
});
