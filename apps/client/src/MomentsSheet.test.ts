// The gestures' sheet drawn to HTML, in English and Spanish: a gesture the shop sells that the
// player doesn't own carries a coin and its price, one gotten another way a padlock alone, and the
// rest their word; under them, a region screen readers hear, empty until a press, which says a
// gesture isn't the player's yet once the room refused one. Drawing it sends nothing.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { Shop } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import MomentsSheet from './MomentsSheet.svelte';

const SHOP: Shop = {
	coins: 30,
	items: [
		{ item: 'gesture:bow', price: 50, wearable: false },
		{ item: 'gesture:cumbia', rank: 'gold', wearable: false },
		{ item: 'gesture:dance', price: 10, wearable: true },
	],
};

const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });

const textOf = (html: string): string =>
	html
		.replace(/<!--.*?-->/gs, '')
		.replace(/<[^>]*>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

const unsent = (): never => {
	throw new Error('drawing it sends nothing');
};

/** The sheet's gestures, each its words and whether it carries a padlock, and what's under them. */
function drawn(locale: Locale, refused = false) {
	const html = render(MomentsSheet, {
		props: {
			i18n: i18nIn(locale),
			shop: SHOP,
			refused,
			onGesture: unsent,
			onPhrase: unsent,
			onClose: unsent,
		},
	}).body;
	const start = html.indexOf('class="choices');
	const gestures = html.slice(start, html.indexOf('</div>', start));
	const region = html.slice(html.indexOf('role="status"'));
	return {
		gestures: [...gestures.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map(
			([, inner = '']) => ({ text: textOf(inner), padlock: inner.includes('class="icon') }),
		),
		offer: textOf(region.slice(region.indexOf('>') + 1, region.indexOf('</div>'))),
	};
}

describe.each(LOCALES)('MomentsSheet in %s', (locale) => {
	const t = translator(locale);

	it('marks a sold gesture with a coin and its price, and one earned another way with a padlock alone', () => {
		const { gestures } = drawn(locale);
		expect(gestures).toContainEqual({
			text: `${t('moments.gesture.bow')} 50 ${t('profile.coins', { count: 50 })}`,
			padlock: false,
		});
		expect(gestures).toContainEqual({ text: t('moments.gesture.cumbia'), padlock: true });
		expect(gestures).toContainEqual({ text: t('moments.gesture.dance'), padlock: false });
		expect(gestures).toContainEqual({ text: t('moments.gesture.wave'), padlock: false });
	});

	it('offers nothing before a press, and says a gesture isn’t the player’s once the room refused one', () => {
		expect(drawn(locale).offer).toBe('');
		expect(drawn(locale, true).offer).toBe(t('account.lockedCosmetic'));
	});
});
