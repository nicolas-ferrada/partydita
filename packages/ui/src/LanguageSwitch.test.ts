// The language switch drawn to HTML, in every language the app ships: a radio group named in the
// screen's language, a choice for each language the build offers named in its own and marked as in
// it, the current one picked; and small, each by its short name, said in full.
import {
	LOCALES,
	localeName,
	localeShortName,
	localeTag,
	translator,
	type Locale,
} from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { I18n } from './i18n.svelte';
import LanguageSwitch from './LanguageSwitch.svelte';

const i18nIn = (locale: Locale, offered: readonly Locale[] = LOCALES): I18n => ({
	locale,
	offered,
	t: translator(locale),
	setLocale() {},
});

describe('the language switch', () => {
	it.each(LOCALES)('names each language in its own, the current one picked, in %s', (locale) => {
		const html = render(LanguageSwitch, { props: { i18n: i18nIn(locale) } }).body;
		expect(html).toMatch(
			new RegExp(`role="radiogroup"[^>]*aria-label="${translator(locale)('language.label')}"`),
		);
		const choices = [...html.matchAll(/<label[^>]*lang="([\w-]+)"[^>]*>\s*<input([^>]*)>/g)];
		expect(choices.map(([, lang]) => lang)).toEqual(LOCALES.map(localeTag));
		for (const [, lang, input] of choices) {
			expect(/\schecked[\s=>]/.test(input ?? ''), lang).toBe(lang === localeTag(locale));
		}
		for (const each of LOCALES) expect(html).toContain(localeName(each));
	});

	it.each(LOCALES)('shows each by its short name when small, said in full, in %s', (locale) => {
		const html = render(LanguageSwitch, { props: { i18n: i18nIn(locale), small: true } }).body;
		const choices = [
			...html.matchAll(/<label[^>]*lang="([\w-]+)"[^>]*>\s*<input([^>]*)>[\s\S]*?<\/label>/g),
		];
		expect(choices.map(([, lang]) => lang)).toEqual(LOCALES.map(localeTag));
		LOCALES.forEach((each, i) => {
			const [shown = '', , input = ''] = choices[i] ?? [];
			expect(input, each).toContain(`aria-label="${localeName(each)}"`);
			expect(shown.replace(/<[^>]*>/g, ' '), each).toContain(localeShortName(each));
		});
	});

	it('lists only the languages the build offers', () => {
		const html = render(LanguageSwitch, { props: { i18n: i18nIn('es', ['es', 'en']) } }).body;
		const choices = [...html.matchAll(/<label[^>]*lang="([\w-]+)"/g)];
		expect(choices.map(([, lang]) => lang)).toEqual(['es', 'en']);
		expect(html).not.toContain(localeName('pt'));
	});
});
