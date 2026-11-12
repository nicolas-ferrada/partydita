// The dialog that asks to confirm leaving the room, drawn to HTML: "Leave" and "Stay", which the
// focus starts on, and under them, "Watch from the audience", with what it does.
import { LOCALES, translator, type ActionOutcome, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import LeaveRoom from './LeaveRoom.svelte';

function dialogIn(locale: Locale): string {
	const i18n: I18n = { locale, t: translator(locale), setLocale() {} };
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
			const stay = html.indexOf(`>${t('room.stay')}</button>`);
			// Its words after its icon, which screen readers skip.
			const watch = /<button[^>]*aria-describedby="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g;
			const described = [...html.matchAll(watch)].find(
				([, , inside = '']) => inside.replace(/<[^>]+>/g, '').trim() === t('toAudience.watch'),
			);
			expect(ask).toBeGreaterThan(-1);
			expect(described).toBeDefined();
			expect(html.indexOf(t('toAudience.watch'))).toBeGreaterThan(stay);
			expect(html).toContain(`id="${described?.[1] ?? ''}">${t('toAudience.body')}</p>`);
		},
	);

	it('keeps "Stay" where the focus starts', () => {
		const t = translator('en');
		expect(dialogIn('en')).toMatch(
			new RegExp(`<span class="stay[^"]*"><button[^>]*>${t('room.stay')}</button></span>`),
		);
	});
});
