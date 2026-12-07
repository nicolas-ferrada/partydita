// The dialog that asks to confirm leaving the room, drawn to HTML: "Stay", which the focus starts
// on, and "Leave", and under "or", "Watch from the audience", a row with what it does.
import { LOCALES, translator, type ActionOutcome, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import LeaveRoom from './LeaveRoom.svelte';

function dialogIn(locale: Locale): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(LeaveRoom, {
		props: {
			i18n,
			// Nothing is pressed here, so nothing is answered.
			connection: { act: () => new Promise<ActionOutcome>(() => {}) },
			onLeave() {},
			onStay() {},
		},
	}).body.replace(/<!--.*?-->/g, '');
}

describe('the dialog that asks to confirm leaving', () => {
	it.each(LOCALES)(
		'offers watching from the audience under leaving, with what it does, in %s',
		(locale) => {
			const t = translator(locale);
			const html = dialogIn(locale);
			const ask = html.indexOf(t('room.leaveConfirm'));
			const leave = html.search(new RegExp(`</svg>${t('room.leave')}</button>`));
			// One button, named by all its words: what it does, and what that means.
			const watch = new RegExp(
				`<button type="button" class="row[^"]*"[^>]*>.*?${t('toAudience.watch')}</span>.*?${t('toAudience.body')}</span>.*?</button>`,
				's',
			);
			expect(ask).toBeGreaterThan(-1);
			expect(leave).toBeGreaterThan(ask);
			expect(html).toMatch(watch);
			expect(html.indexOf(t('toAudience.watch'))).toBeGreaterThan(leave);
			expect(html.indexOf(`>${t('room.or')}</p>`)).toBeGreaterThan(leave);
			expect(html.indexOf(`>${t('room.or')}</p>`)).toBeLessThan(
				html.indexOf(t('toAudience.watch')),
			);
		},
	);

	it('keeps "Stay" first, where the focus starts, and "Leave" the main action', () => {
		const t = translator('en');
		const html = dialogIn('en');
		expect(html).toMatch(
			new RegExp(
				`<span class="stay[^"]*"><button type="button" class="button secondary[^"]*"[^>]*>${t('room.stay')}</button></span>`,
			),
		);
		expect(html).toMatch(
			new RegExp(
				`<button type="button" class="button primary[^"]*"[^>]*><svg.*?</svg>${t('room.leave')}</button>`,
				's',
			),
		);
		expect(html.indexOf(t('room.stay'))).toBeLessThan(html.indexOf(`</svg>${t('room.leave')}`));
	});
});
