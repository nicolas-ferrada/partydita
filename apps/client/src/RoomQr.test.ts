// The room's QR code drawn to HTML, in every language the app ships: a sheet titled "Scan it with
// your phone's camera", with "Close", the code's light square named by the room's link, and the
// room's code under it. A page drawn to HTML never fetches the encoder, so no dark module shows.
import { LOCALES, translator, UNAVAILABLE, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import RoomQr from './RoomQr.svelte';

const LINK = 'https://partydita.com/?room=KMRT&lang=en';

function dialogIn(locale: Locale): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(RoomQr, {
		props: {
			i18n,
			code: 'KMRT',
			link: LINK,
			version: { checkNow: () => Promise.resolve(false) },
			relaunch: UNAVAILABLE,
			onClose() {},
		},
	}).body.replace(/<!--.*?-->/gs, '');
}

describe('the room’s QR code', () => {
	it.each(LOCALES)('is a sheet titled to scan it, with "Close", in %s', (locale) => {
		const t = translator(locale);
		const html = dialogIn(locale);
		const title = /<h2 id="([^"]+)"[^>]*>([^<]*)<\/h2>/.exec(html);
		expect(title?.[2]).toBe(t('room.qrTitle'));
		expect(html).toMatch(
			new RegExp(`role="dialog" aria-modal="true" aria-labelledby="${title?.[1] ?? '?'}"`),
		);
		// Its round "Close", named for screen readers.
		expect(html).toMatch(
			new RegExp(`<button type="button" class="round[^"]*" aria-label="${t('room.qrClose')}"`),
		);
		// A tap outside closes it too, under the same name.
		expect(html).toMatch(
			new RegExp(`class="veil[^"]*" tabindex="-1" aria-label="${t('room.qrClose')}"`),
		);
	});

	it('shows the code’s light square, named by the room’s link, and the room’s code under it', () => {
		const html = dialogIn('en');
		const square = /<svg class="qr[^"]*"[^>]*>(.*?)<\/svg>/s.exec(html);
		expect(square?.[0]).toContain(`role="img" aria-label="${LINK.replace('&', '&amp;')}"`);
		// The theme's light, under the dark modules to come: never light on dark.
		expect(square?.[1]).toMatch(/<rect class="light[^"]*" width="100%" height="100%"/);
		expect(square?.[1]).not.toContain('<path');
		expect(html.indexOf('</svg>')).toBeLessThan(html.search(/<p class="code[^"]*">KMRT<\/p>/));
		expect(html).toMatch(/aria-busy="true"/);
	});
});
