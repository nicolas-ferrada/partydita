// The card that offers a public room to a player alone in the Activity's room, drawn to HTML: the
// question, the nickname they'd play under with "Change", "Go to a public room", busy while one is
// looked for, and why none came.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { OfferState } from './publicOffer';
import PublicOfferCard from './PublicOfferCard.svelte';

function cardIn(
	locale: Locale,
	offer: Exclude<OfferState, { readonly kind: 'hidden' }> = { kind: 'shown' },
): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(PublicOfferCard, {
		props: { i18n, offer, name: 'Luna', onGo() {}, onChange() {}, onClose() {} },
	}).body.replace(/<!--.*?-->/g, '');
}

describe('the card that offers a public room', () => {
	it.each(LOCALES)(
		'asks, names the nickname with Change, and offers going and closing, in %s',
		(locale) => {
			const t = translator(locale);
			const html = cardIn(locale);
			expect(html).toMatch(new RegExp(`<h2[^>]*>${escaped(t('activity.offerTitle'))}</h2>`));
			expect(html).toContain(t('activity.offerAs', { name: 'Luna' }));
			expect(html).toMatch(buttonSaying(t('activity.offerChange')));
			expect(html).toMatch(buttonSaying(t('activity.offerGo')));
			expect(html).toContain(`aria-label="${t('activity.offerClose')}"`);
			expect(html).not.toContain('role="alert"');
		},
	);

	it('is busy while a public room is looked for', () => {
		expect(cardIn('en', { kind: 'finding' })).toContain('aria-busy="true"');
		expect(cardIn('en')).not.toContain('aria-busy="true"');
	});

	it('says why no public room came', () => {
		const t = translator('en');
		expect(cardIn('en', { kind: 'failed', failure: 'room.serversFull' })).toMatch(
			new RegExp(`role="alert"[^>]*>${escaped(t('room.serversFull'))}</p>`),
		);
	});
});

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buttonSaying = (text: string) =>
	new RegExp(`<button[^>]*>[\\s\\S]*${escaped(text)}[\\s\\S]*</button>`);
