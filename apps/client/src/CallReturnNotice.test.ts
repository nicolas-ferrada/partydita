// The notice of the way back to the Activity's room drawn to HTML: that someone joined, the seconds
// left as a timer, which screen readers don't hear each time it changes, and "Stay".
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import CallReturnNotice from './CallReturnNotice.svelte';

const UNTIL = 50_000;

function noticeIn(locale: Locale, now: number): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(CallReturnNotice, {
		props: { i18n, until: UNTIL, now: () => now, onStay() {} },
	}).body.replace(/<!--.*?-->/g, '');
}

describe('the notice of the way back to the Activity’s room', () => {
	it.each(LOCALES)('says someone joined, the seconds left and Stay, in %s', (locale) => {
		const t = translator(locale);
		const html = noticeIn(locale, UNTIL - 6_500);
		expect(html).toContain(t('activity.returnTitle'));
		expect(html).toMatch(
			new RegExp(`<p class="line[^"]*" role="timer">${t('activity.returnIn', { seconds: 7 })}</p>`),
		);
		expect(html).toMatch(new RegExp(`<button[^>]*>[\\s\\S]*${t('room.stay')}[\\s\\S]*</button>`));
	});

	it('stays at none left once the time is up, until the player goes', () => {
		const t = translator('en');
		expect(noticeIn('en', UNTIL + 2_000)).toContain(t('activity.returnIn', { seconds: 0 }));
	});
});
