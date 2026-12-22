// The consent drawn to HTML, in English and Spanish, on every screen where a player accepts the
// terms: the entry, and "Before you play" and "We updated the terms", which a pending sign-in and a
// session's review show. It's one line that names the button under or over it, with the protocol's
// age, and the terms and the privacy notice as links within it, to their pages in the language on
// screen. The button is described by the line, whose words leave out what only the links' own
// descriptions say.
import { LOCALES, translator, UNAVAILABLE, type Locale } from '@partydita/core';
import { CONSENT_MINIMUM_AGE } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import BeforeYouPlay from './BeforeYouPlay.svelte';
import Consent from './Consent.svelte';
import Entry from './Entry.svelte';

const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

const draw = <Props extends Record<string, unknown>>(
	component: Component<Props>,
	props: Props,
): string => render(component, { props }).body.replace(/<!--.*?-->/gs, '');

// What a screen reader reads of some HTML, without what's hidden: a link's description.
const textOf = (html: string): string =>
	html
		.replace(/<(\w+)[^>]*\shidden[\s>=][^>]*>[\s\S]*?<\/\1>/g, '')
		.replace(/<[^>]*>/g, '')
		.replace(/&amp;/g, '&');

const unexpected = (): never => {
	throw new Error('drawing a screen does nothing');
};

/** The consent a screen draws: its line's id and words, and its links, each its page and name. */
function consentIn(html: string) {
	const line = /<p class="consent[^"]*" id="([^"]*)"[^>]*>([\s\S]*?)<\/p>/.exec(html);
	const inner = line?.[2] ?? '';
	return {
		id: line?.[1],
		text: textOf(inner),
		links: [
			...inner.matchAll(
				/<a[^>]* href="([^"]*)" target="_blank" rel="noopener" aria-describedby="([^"]*)"[^>]*>([^<]*)<\/a><span id="([^"]*)" hidden[^>]*>([^<]*)</g,
			),
		].map(([, page, describedBy, name, hintId, hint]) => ({
			page,
			name,
			hint,
			described: describedBy === hintId,
		})),
	};
}

/** The screen's button that accepts: its words, and the id of the text it's described by. */
function acceptIn(html: string) {
	const button = /<button[^>]*aria-describedby="([^"]*)"[^>]*>([\s\S]*?)<\/button>/.exec(html);
	return { describedBy: button?.[1], label: textOf(button?.[2] ?? '').trim() };
}

const SCREENS = {
	'the entry': {
		action: 'entry.play',
		draw: (i18n: I18n) =>
			draw(Entry, {
				i18n,
				withLaterTexts: (load) => load,
				session: { replaceWith: unexpected },
				arrival: { platform: 'web' },
				invited: undefined,
				openPage: undefined,
				top: 0,
				signInWith: undefined,
				signInFailure: undefined,
				pickUpAgain: undefined,
				onMaintenance: unexpected,
				onOutdated: unexpected,
				relaunch: UNAVAILABLE,
			}),
	},
	'“Before you play”': {
		action: 'beforeYouPlay.accept',
		draw: (i18n: I18n) =>
			draw(BeforeYouPlay, {
				i18n,
				top: 0,
				openPage: undefined,
				onAccept: unexpected,
				onNotNow: unexpected,
				onMaintenance: unexpected,
			}),
	},
	'“We updated the terms”': {
		action: 'beforeYouPlay.accept',
		draw: (i18n: I18n) =>
			draw(BeforeYouPlay, {
				i18n,
				top: 0,
				openPage: undefined,
				changed: true,
				onAccept: unexpected,
				onNotNow: unexpected,
				onMaintenance: unexpected,
			}),
	},
} as const;

describe('the consent', () => {
	it('says in English, in one line, what pressing the button confirms and accepts', () => {
		const shown = consentIn(draw(Consent, { i18n: i18nIn('en'), id: 'c', action: 'Play' }));
		expect(shown.id).toBe('c');
		expect(shown.text).toBe(
			'By pressing “Play”, you confirm you’re 14 or older and accept the Terms of use and the Privacy notice.',
		);
		expect(shown.links.map(({ name }) => name)).toEqual(['Terms of use', 'Privacy notice']);
	});

	describe.each(LOCALES)('in %s', (locale) => {
		const t = translator(locale);

		it.each(Object.entries(SCREENS))(
			'reads the same on %s but for the button it names, with both pages inline',
			(_, screen) => {
				const html = screen.draw(i18nIn(locale));
				const shown = consentIn(html);
				const action = t(screen.action);
				expect(shown.text).toBe(
					t('consent.line', {
						action,
						age: CONSENT_MINIMUM_AGE,
						terms: t('legal.terms'),
						privacy: t('legal.privacy'),
					}),
				);
				expect(shown.links).toEqual([
					{
						page: `/terms?lang=${locale}`,
						name: t('legal.terms'),
						hint: t('legal.newTab'),
						described: true,
					},
					{
						page: `/privacy?lang=${locale}`,
						name: t('legal.privacy'),
						hint: t('legal.newTab'),
						described: true,
					},
				]);
				// The line names the button that accepts, which it describes.
				const accept = acceptIn(html);
				expect(accept.label).toBe(action);
				expect(shown.id).toBeDefined();
				expect(accept.describedBy).toBe(shown.id);
			},
		);

		it('says the terms changed only where they did', () => {
			const first = SCREENS['“Before you play”'].draw(i18nIn(locale));
			const changed = SCREENS['“We updated the terms”'].draw(i18nIn(locale));
			expect(first).toContain(t('beforeYouPlay.title'));
			expect(first).not.toContain(t('beforeYouPlay.changed'));
			expect(changed).toContain(t('beforeYouPlay.updatedTitle'));
			expect(changed).toContain(t('beforeYouPlay.changed'));
		});
	});
});
