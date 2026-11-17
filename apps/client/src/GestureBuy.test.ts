// "Buy" under the plaza's gestures, drawn to HTML in English and Spanish, for a gesture the shop
// sells that the player pressed: "Buy for N coins" where their coins pay for it, else how many more
// coins it takes, with no button. Drawing it sends nothing.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import GestureBuy from './GestureBuy.svelte';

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

/** "Buy" drawn for the bow, at 50 coins, `missing` more than the player has. */
function drawn(locale: Locale, missing: number) {
	const html = render(GestureBuy, {
		props: {
			i18n: i18nIn(locale),
			gesture: 'bow',
			offer: { kind: 'sold', item: 'gesture:bow', price: 50, missing },
			back: 'bow-button',
			onBuy: unsent,
			onGesture: unsent,
			onMaintenance: unsent,
		},
	}).body;
	return {
		text: textOf(html),
		buttons: [...html.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map(([, inner = '']) =>
			textOf(inner),
		),
	};
}

describe.each(LOCALES)('GestureBuy in %s', (locale) => {
	const t = translator(locale);

	it('offers "Buy for N coins" where the coins pay for it', () => {
		expect(drawn(locale, 0)).toEqual({
			text: t('account.buyFor', { count: 50 }),
			buttons: [t('account.buyFor', { count: 50 })],
		});
	});

	it('says how many more coins it takes where they don’t, with no button', () => {
		expect(drawn(locale, 30)).toEqual({
			text: t('account.coinsShort', { count: 30 }),
			buttons: [],
		});
		expect(drawn(locale, 1)).toEqual({ text: t('account.coinsShortOne'), buttons: [] });
	});
});
