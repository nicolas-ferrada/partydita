// The Shop's tabs, in their order: the character's colors, its body's and the one of all it wears;
// each piece it wears, the head's, the face's, the neck's and the pattern; then the plaza's
// gestures. And the tab a controller's shoulder buttons go to, round from the last to the first.
import type { MessageKey } from '@partydita/core';

export const SHOP_TABS = ['colors', 'accessory', 'face', 'neck', 'pattern', 'gestures'] as const;

export type ShopTab = (typeof SHOP_TABS)[number];

/** Each tab, by its title. */
export const TAB_TITLES = {
	colors: 'shop.colors',
	accessory: 'account.characterHead',
	face: 'account.characterFace',
	neck: 'account.characterNeck',
	pattern: 'account.characterPattern',
	gestures: 'moments.gestures',
} as const satisfies Record<ShopTab, MessageKey>;

/** The tab `step` away from `tab`: the next one, or with -1 the one before, round the ends. */
export function nextTab(tab: ShopTab, step: 1 | -1): ShopTab {
	const at = SHOP_TABS.indexOf(tab);
	return SHOP_TABS[(at + step + SHOP_TABS.length) % SHOP_TABS.length] ?? tab;
}
