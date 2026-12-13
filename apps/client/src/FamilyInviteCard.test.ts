// The card that asks a player in a public room whether they play with their family, drawn to HTML:
// the question as its heading, "Invite your family" and its close.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import FamilyInviteCard from './FamilyInviteCard.svelte';

function cardIn(locale: Locale): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(FamilyInviteCard, { props: { i18n, onInvite() {}, onClose() {} } }).body.replace(
		/<!--.*?-->/g,
		'',
	);
}

describe('the card that invites the family', () => {
	it.each(LOCALES)('asks, and offers inviting and closing, in %s', (locale) => {
		const t = translator(locale);
		const html = cardIn(locale);
		expect(html).toMatch(new RegExp(`<h2[^>]*>${escaped(t('family.title'))}</h2>`));
		expect(html).toMatch(buttonSaying(t('family.invite')));
		expect(html).toContain(`aria-label="${t('family.close')}"`);
	});

	it('names itself by its question', () => {
		const html = cardIn('en');
		const labelled = /<section[^>]*aria-labelledby="([^"]+)"/.exec(html)?.[1];
		expect(labelled).toBeDefined();
		expect(html).toContain(`<h2 id="${labelled}"`);
	});
});

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buttonSaying = (text: string) =>
	new RegExp(`<button[^>]*>[\\s\\S]*${escaped(text)}[\\s\\S]*</button>`);
