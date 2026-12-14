// The card that asks a player in a public room whether they play with their family, drawn to HTML:
// the question as its heading, "Invite your family" in the secondary look, and its close.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import FamilyCard from './FamilyCard.svelte';

function cardIn(locale: Locale): string {
	return render(FamilyCard, {
		props: { kit: translator(locale), onInvite() {}, onClose() {} },
	}).body.replace(/<!--.*?-->/g, '');
}

describe('the card that invites the family', () => {
	it.each(LOCALES)('asks, and offers inviting and closing, in %s', (locale) => {
		const t = translator(locale);
		const html = cardIn(locale);
		expect(html).toMatch(new RegExp(`<h2[^>]*>${escaped(t('family.title'))}</h2>`));
		expect(html).toMatch(buttonSaying('secondary', t('family.invite')));
		expect(html).toContain(`aria-label="${t('family.close')}"`);
	});

	it('names itself by its question', () => {
		const html = cardIn('en');
		const labelled = /<section[^>]*aria-labelledby="([^"]+)"/.exec(html)?.[1];
		expect(labelled).toBeDefined();
		expect(html).toContain(`<h2 id="${labelled}"`);
	});

	it('has no primary of its own, and its button before its close', () => {
		const html = cardIn('en');
		expect(html).not.toContain('button primary');
		const t = translator('en');
		expect(html.indexOf(t('family.invite'))).toBeLessThan(
			html.indexOf(`aria-label="${t('family.close')}"`),
		);
	});
});

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buttonSaying = (look: string, text: string) =>
	new RegExp(
		`<button[^>]*class="button ${look}[^"]*"[^>]*>[\\s\\S]*?${escaped(text)}[\\s\\S]*?</button>`,
	);
