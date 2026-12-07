// The dialog with the address of a link a controller pressed, drawn to HTML: what to do, the
// address whole, and "Copy", which the focus starts on, where the platform copies.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import BlockedLinkDialog from './BlockedLinkDialog.svelte';

const ADDRESS = 'https://example.com/terms?lang=en';

function dialogIn(locale: Locale, copies: boolean): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(BlockedLinkDialog, {
		props: {
			i18n,
			address: ADDRESS,
			copy: copies ? () => Promise.resolve(true) : undefined,
			onClose() {},
		},
	}).body.replace(/<!--.*?-->/g, '');
}

const buttonsOf = (html: string) =>
	[...html.matchAll(/<button type="button"(?![^>]*tabindex="-1")[^>]*>([^<]*)<\/button>/g)].map(
		([, text]) => text,
	);

describe('the dialog with a link’s address', () => {
	it.each(LOCALES)(
		'says to open the address in the browser, and shows it whole, in %s',
		(locale) => {
			const t = translator(locale);
			const html = dialogIn(locale, true);
			expect(html).toContain(`>${t('blockedLink.title')}</h2>`);
			expect(html).toContain(`>${t('blockedLink.body')}</p>`);
			expect(html).toContain(`<p class="address`);
			expect(html).toContain(`>${ADDRESS}</p>`);
			expect(html).toMatch(/role="dialog" aria-modal="true"/);
		},
	);

	it.each(LOCALES)(
		'offers closing, then copying it, the primary, where the platform copies, in %s',
		(locale) => {
			const t = translator(locale);
			const html = dialogIn(locale, true);
			expect(buttonsOf(html)).toEqual([t('blockedLink.close'), t('blockedLink.copy')]);
			expect(html).toMatch(
				new RegExp(
					`<button type="button" class="button secondary[^"]*"[^>]*>${t('blockedLink.close')}<`,
				),
			);
			expect(html).toMatch(
				new RegExp(
					`<button type="button" class="button primary[^"]*"[^>]*>${t('blockedLink.copy')}<`,
				),
			);
		},
	);

	it('offers only closing where the platform doesn’t copy', () => {
		const t = translator('en');
		expect(buttonsOf(dialogIn('en', false))).toEqual([t('blockedLink.close')]);
	});

	it('keeps a status, empty until a copy, for screen readers to hear how it went', () => {
		expect(dialogIn('en', true)).toMatch(/<p class="note[^"]*" role="status">\s*<\/p>/);
	});
});
