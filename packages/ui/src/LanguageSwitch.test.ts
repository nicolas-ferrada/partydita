// The language switch drawn to HTML, in every language the app ships: a radio group named in the
// screen's language, a choice for each language named in its own and marked as in it, the current
// one picked; and small, each by its short name, said in full.
import { LOCALES, localeName, localeShortName, translator, type Locale } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { I18n } from './i18n.svelte';
import LanguageSwitch from './LanguageSwitch.svelte';

const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });

describe('the language switch', () => {
	it.each(LOCALES)('names each language in its own, the current one picked, in %s', (locale) => {
		const html = render(LanguageSwitch, { props: { i18n: i18nIn(locale) } }).body;
		expect(html).toMatch(
			new RegExp(`role="radiogroup"[^>]*aria-label="${translator(locale)('language.label')}"`),
		);
		const choices = [...html.matchAll(/<label[^>]*lang="(\w+)"[^>]*>\s*<input([^>]*)>/g)];
		expect(choices.map(([, lang]) => lang)).toEqual([...LOCALES]);
		for (const [, lang, input] of choices) {
			expect(/\schecked[\s=>]/.test(input ?? ''), lang).toBe(lang === locale);
			expect(html).toContain(localeName(lang as Locale));
		}
	});

	it.each(LOCALES)('shows each by its short name when small, said in full, in %s', (locale) => {
		const html = render(LanguageSwitch, { props: { i18n: i18nIn(locale), small: true } }).body;
		const choices = [
			...html.matchAll(/<label[^>]*lang="(\w+)"[^>]*>\s*<input([^>]*)>[\s\S]*?<\/label>/g),
		];
		expect(choices.map(([, lang]) => lang)).toEqual([...LOCALES]);
		for (const [shown = '', lang, input = ''] of choices) {
			expect(input, lang).toContain(`aria-label="${localeName(lang as Locale)}"`);
			expect(shown.replace(/<[^>]*>/g, ' '), lang).toContain(localeShortName(lang as Locale));
		}
	});
});
