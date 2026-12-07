// The gestures' sheet drawn to HTML, in English and Spanish: a gesture the shop sells that the
// player doesn't own carries a coin and its price, one gotten another way a padlock alone, and the
// rest their word; each one the player doesn't own says its press opens a dialog, the Shop; under
// them, a region screen readers hear, empty, which says a gesture isn't the player's yet once the
// room refused one. Drawing it sends nothing, and opens nothing.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { PLAZA_GESTURES, PLAZA_PHRASES, type Shop } from '@partydita/protocol';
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

const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

const textOf = (html: string): string =>
	html
		.replace(/<!--.*?-->/gs, '')
		.replace(/<[^>]*>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

const unsent = (): never => {
	throw new Error('drawing it sends nothing, and opens nothing');
};

/** The sheet's gestures, each its words, whether it carries a padlock and whether it opens the Shop. */
function drawn(locale: Locale, refused = false) {
	const html = render(MomentsSheet, {
		props: {
			i18n: i18nIn(locale),
			shop: SHOP,
			refused,
			onGesture: unsent,
			onPhrase: unsent,
			onShop: unsent,
			onClose: unsent,
		},
	}).body;
	const start = html.indexOf('class="choices');
	const gestures = html.slice(start, html.indexOf('</div>', start));
	const region = html.slice(html.indexOf('role="status"'));
	return {
		gestures: [...gestures.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].map(
			([, attributes = '', inner = '']) => ({
				text: textOf(inner),
				padlock: inner.includes('class="icon'),
				shop: attributes.includes('aria-haspopup="dialog"'),
			}),
		),
		buttons: [...html.matchAll(/<button/g)].length,
		said: textOf(region.slice(region.indexOf('>') + 1, region.indexOf('</div>'))),
	};
}

describe.each(LOCALES)('MomentsSheet in %s', (locale) => {
	const t = translator(locale);

	it('marks a sold gesture with a coin and its price, and one earned another way with a padlock alone, both opening the Shop', () => {
		const { gestures } = drawn(locale);
		expect(gestures).toContainEqual({
			text: `${t('moments.gesture.bow')} 50 ${t('profile.coins', { count: 50 })}`,
			padlock: false,
			shop: true,
		});
		expect(gestures).toContainEqual({
			text: t('moments.gesture.cumbia'),
			padlock: true,
			shop: true,
		});
		expect(gestures).toContainEqual({
			text: t('moments.gesture.dance'),
			padlock: false,
			shop: false,
		});
		expect(gestures).toContainEqual({
			text: t('moments.gesture.wave'),
			padlock: false,
			shop: false,
		});
	});

	it('buys nothing: its buttons are the gestures, the phrases, Close and the veil, and nothing is said under them', () => {
		const { gestures, buttons, said } = drawn(locale);
		expect(gestures).toHaveLength(PLAZA_GESTURES.length);
		expect(buttons).toBe(PLAZA_GESTURES.length + PLAZA_PHRASES.length + 2);
		expect(said).toBe('');
	});

	it('says a gesture isn’t the player’s once the room refused one', () => {
		expect(drawn(locale, true).said).toBe(t('account.lockedCosmetic'));
	});
});
