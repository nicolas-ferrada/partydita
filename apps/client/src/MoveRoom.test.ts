// The question before going to another room, drawn to HTML: "Go to the other room?" and "You'll
// leave this one." on the web; inside an Activity, before a public room, "Go to a public room?" and
// the nickname the player would play under, under "You'll leave this one." only where someone else
// is in the room; "Stay" first, then "Go".
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import MoveRoom from './MoveRoom.svelte';

function questionIn(locale: Locale, props: { name?: string; leaving?: boolean } = {}): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(MoveRoom, { props: { i18n, ...props, onGo() {}, onStay() {} } }).body.replace(
		/<!--.*?-->/g,
		'',
	);
}

describe('the question before going to another room', () => {
	it.each(LOCALES)(
		'asks to go to the other room, and says the player leaves this one, in %s',
		(locale) => {
			const t = translator(locale);
			const html = questionIn(locale);
			expect(html).toContain(t('room.moveConfirm'));
			expect(html).toContain(t('room.moveMeans'));
			expect(html).not.toContain(t('room.publicConfirm'));
		},
	);

	it.each(LOCALES)(
		'inside an Activity, asks to go to a public room and names the nickname, in %s',
		(locale) => {
			const t = translator(locale);
			const html = questionIn(locale, { name: 'Beto', leaving: false });
			expect(t('room.publicConfirm')).not.toBe('');
			expect(html).toContain(t('room.publicConfirm'));
			expect(html).toContain(t('activity.offerAs', { name: 'Beto' }));
			expect(html).not.toContain(t('room.moveConfirm'));
			expect(html).not.toContain(t('room.moveMeans'));
		},
	);

	it('with someone else in the room, says both in one question, which screen readers hear with it', () => {
		const t = translator('en');
		const html = questionIn('en', { name: 'Beto', leaving: true });
		const means = html.match(/aria-describedby="([^"]+)"/)?.[1];
		const words = new RegExp(
			`<div class="means[^"]*" id="${means}"><p[^>]*>${t('room.moveMeans')}</p>\\s*<p[^>]*>${t('activity.offerAs', { name: 'Beto' })}</p></div>`,
		);
		expect(html).toMatch(words);
	});

	it('keeps "Stay" first, where the focus starts, and "Go" the main action', () => {
		const t = translator('es');
		const html = questionIn('es', { name: 'Beto', leaving: false });
		expect(html.indexOf(`>${t('room.stay')}</button>`)).toBeLessThan(
			html.indexOf(`</svg>${t('room.go')}</button>`),
		);
	});
});
