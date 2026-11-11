// The consent drawn to HTML, in English and Spanish, on every screen where a player accepts the
// terms: the entry, and "Before you play", which a pending sign-in and a session's review both
// show. Its words are the ones players accepted under the consent's version, the age is the
// protocol's, and the terms and the privacy notice link to their pages in the language on screen.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { CONSENT_MINIMUM_AGE } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import BeforeYouPlay from './BeforeYouPlay.svelte';
import Consent from './Consent.svelte';
import Entry from './Entry.svelte';

const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });

const draw = <Props extends Record<string, unknown>>(
	component: Component<Props>,
	props: Props,
): string => render(component, { props }).body.replace(/<!--.*?-->/gs, '');

const textOf = (html: string): string =>
	html
		.replace(/<[^>]*>/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/\s+/g, ' ')
		.trim();

const unexpected = (): never => {
	throw new Error('drawing a screen does nothing');
};

/** The consent a screen draws: its paragraphs, and its links, each its page and its name. */
function consentIn(html: string) {
	const consent = /<div class="consent[^"]*">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '';
	const statement = /<p id="([^"]*)"[^>]*>([\s\S]*?)<\/p>/.exec(consent);
	return {
		paragraphs: [...consent.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(([, inner = '']) =>
			textOf(inner),
		),
		statementId: statement?.[1],
		links: [
			...consent.matchAll(/<a href="([^"]*)" target="_blank" rel="noopener"[^>]*>([^<]*)</g),
		].map(([, page, name = '']) => ({ page, name: name.trim() })),
	};
}

/** The id of the text the screen's button that accepts is described by. */
const acceptDescribedBy = (html: string): string | undefined =>
	/<button[^>]*aria-describedby="([^"]*)"/.exec(html)?.[1];

const SCREENS = {
	'the entry': (i18n: I18n) =>
		draw(Entry, {
			i18n,
			session: { replaceWith: unexpected },
			invited: undefined,
			openPage: undefined,
			top: 0,
			signInWith: undefined,
			signInFailure: undefined,
			pickUpAgain: undefined,
			onMaintenance: unexpected,
			onOutdated: unexpected,
		}),
	'“Before you play”': (i18n: I18n) =>
		draw(BeforeYouPlay, {
			i18n,
			top: 0,
			openPage: undefined,
			onAccept: unexpected,
			onNotNow: unexpected,
			onMaintenance: unexpected,
		}),
} as const;

describe('the consent', () => {
	it('says in English what players accepted under its version', () => {
		const shown = consentIn(draw(Consent, { i18n: i18nIn('en'), id: 'c' }));
		expect(shown.paragraphs).toEqual([
			'Partydita keeps the minimum for you to play: your nickname, your progress and what it takes to stop abuse. It’s all in the terms and the privacy notice.',
			'By accepting, you confirm you’re 14 or older and that you accept the Terms of use and the Privacy notice.',
		]);
		expect(shown.links.map(({ name }) => name)).toEqual(['Terms of use', 'Privacy notice']);
	});

	describe.each(LOCALES)('in %s', (locale) => {
		const t = translator(locale);

		it.each(Object.entries(SCREENS))(
			'shows on %s, with the protocol’s age and both pages in the language on screen',
			(_, screen) => {
				const html = screen(i18nIn(locale));
				const shown = consentIn(html);
				expect(shown.paragraphs).toEqual([
					t('consent.body'),
					t('consent.accepting', { age: CONSENT_MINIMUM_AGE }),
				]);
				expect(shown.paragraphs[1]).toContain(String(CONSENT_MINIMUM_AGE));
				expect(shown.links).toEqual([
					{ page: `/terms?lang=${locale}`, name: t('legal.terms') },
					{ page: `/privacy?lang=${locale}`, name: t('legal.privacy') },
				]);
				// The button that accepts says what accepting confirms.
				expect(shown.statementId).toBeDefined();
				expect(acceptDescribedBy(html)).toBe(shown.statementId);
			},
		);
	});
});
