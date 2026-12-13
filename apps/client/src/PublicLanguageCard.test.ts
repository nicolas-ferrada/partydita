// The card that offers a room in the language on screen from a public room in another, drawn to
// HTML: the question as its heading, "Stay" and "Go", "Go" busy while a room is looked for, and why
// none came.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { LanguageState } from './publicLanguage';
import PublicLanguageCard from './PublicLanguageCard.svelte';

type Shown = Exclude<LanguageState, { readonly kind: 'hidden' }>;

function cardIn(locale: Locale, card: Shown = { kind: 'asking', locale }): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(PublicLanguageCard, {
		props: { i18n, card, onGo() {}, onStay() {} },
	}).body.replace(/<!--.*?-->/g, '');
}

describe('the card that offers a room in the language on screen', () => {
	it.each(LOCALES)('asks, naming the language, and offers staying and going, in %s', (locale) => {
		const t = translator(locale);
		const html = cardIn(locale);
		expect(html).toMatch(new RegExp(`<h2[^>]*>${escaped(t('room.languageAsk'))}</h2>`));
		expect(html).toMatch(buttonSaying(t('room.stay')));
		expect(html).toMatch(buttonSaying(t('room.go')));
		expect(html).not.toContain('aria-busy');
		expect(html).not.toContain('role="alert"');
	});

	it('names itself by its question', () => {
		const html = cardIn('en');
		const labelled = /<section[^>]*aria-labelledby="([^"]+)"/.exec(html)?.[1];
		expect(labelled).toBeDefined();
		expect(html).toContain(`<h2 id="${labelled}"`);
	});

	it('says "Go" is busy while a room is looked for', () => {
		expect(cardIn('es', { kind: 'finding', locale: 'es' })).toContain('aria-busy="true"');
	});

	it('says why no room came, with "Go" there to go again', () => {
		const t = translator('es');
		const html = cardIn('es', { kind: 'failed', locale: 'es', failure: 'room.serversFull' });
		expect(html).toContain(`role="alert">${t('room.serversFull')}</p>`);
		expect(html).toMatch(buttonSaying(t('room.go')));
	});
});

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buttonSaying = (text: string) =>
	new RegExp(`<button[^>]*>[\\s\\S]*${escaped(text)}[\\s\\S]*</button>`);
