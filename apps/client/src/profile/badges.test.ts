// The founder's and the guest's badges, drawn to HTML in both languages: the founder's icon and word,
// with what it means read by screen readers right with it, never in a tooltip; the guest's word; both
// in the theme's tones alone.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { FOUNDERS_LEVEL } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import FounderBadge from './FounderBadge.svelte';
import GuestBadge from './GuestBadge.svelte';

const i18nIn = (locale: Locale) => ({ t: translator(locale) });

const founder = (locale: Locale): string =>
	render(FounderBadge, { props: { i18n: i18nIn(locale) } }).body.replace(/<!--.*?-->/gs, '');

const guest = (locale: Locale): string =>
	render(GuestBadge, { props: { i18n: i18nIn(locale) } }).body.replace(/<!--.*?-->/gs, '');

/** A color written as it is, rather than read from the theme. */
const RAW_COLOR = /#[\da-f]{3,8}\b|rgba?\(\s*\d/i;

/** What a screen reader hears of `html`: its words, without what's hidden from it. */
const heard = (html: string): string =>
	html
		.replace(/<(svg|span)[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/\1>/g, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** What shows on screen of `html`: its words, without what only screen readers read. */
const shown = (html: string): string =>
	html
		.replace(/<span class="hidden[^"]*">[\s\S]*?<\/span>/g, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

describe('the founder’s badge', () => {
	it('shows its icon and its word, in the theme’s tones alone', () => {
		const html = founder('en');
		expect(shown(html)).toBe('Founder');
		expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
		expect(html).not.toMatch(RAW_COLOR);
	});

	it('tells screen readers what it means, by the protocol’s founders’ level', () => {
		expect(heard(founder('en'))).toBe(
			`Founder Reached level ${String(FOUNDERS_LEVEL)} during the beta`,
		);
	});

	it.each(LOCALES)('says what it means with no hover in %s', (locale) => {
		const t = translator(locale);
		const html = founder(locale);
		expect(heard(html)).toBe(
			`${t('profile.founder')} ${t('profile.founderMeans', { level: FOUNDERS_LEVEL })}`,
		);
		expect(html).not.toMatch(/\stitle=/);
		expect(html).not.toMatch(/<title>/);
	});

	it('says its word and its meaning in Spanish from its own texts', () => {
		const es = translator('es');
		const en = translator('en');
		expect(shown(founder('es'))).toBe(es('profile.founder'));
		expect(es('profile.founder')).not.toBe(en('profile.founder'));
		expect(es('profile.founderMeans', { level: FOUNDERS_LEVEL })).not.toBe(
			en('profile.founderMeans', { level: FOUNDERS_LEVEL }),
		);
	});
});

describe('the guest’s badge', () => {
	it.each(LOCALES)('shows its word, in the theme’s tones alone, in %s', (locale) => {
		const html = guest(locale);
		expect(heard(html)).toBe(translator(locale)('profile.guest'));
		expect(html).not.toMatch(RAW_COLOR);
	});

	it('says its word in Spanish from its own texts', () => {
		expect(translator('es')('profile.guest')).not.toBe(translator('en')('profile.guest'));
	});
});
