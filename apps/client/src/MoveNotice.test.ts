// The notice of a public room's move drawn to HTML: how many are in the other room, the seconds
// left as a timer, which screen readers don't hear each time it changes, and "Stay".
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { RoomMove } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import MoveNotice from './MoveNotice.svelte';

const MOVE: RoomMove = { people: 6, until: 1_793_551_010_000, stay: [] };

function noticeIn(locale: Locale, now: number | null, move = MOVE): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(MoveNotice, {
		props: { i18n, move, clock: { now: () => now }, onStay() {} },
	}).body.replace(/<!--.*?-->/g, '');
}

describe('the notice of a public room’s move', () => {
	it.each(LOCALES)('says how many are there, the seconds left and Stay, in %s', (locale) => {
		const t = translator(locale);
		const html = noticeIn(locale, MOVE.until - 6_500);
		expect(html).toContain(t('room.publicMove', { count: 6 }));
		expect(html).toMatch(
			new RegExp(`<p class="line[^"]*" role="timer">${t('room.publicMoveIn', { seconds: 7 })}</p>`),
		);
		expect(html).toMatch(new RegExp(`<button[^>]*>[\\s\\S]*${t('room.stay')}[\\s\\S]*</button>`));
	});

	it('names one person as one, and shows no seconds before the server’s clock is known', () => {
		const t = translator('en');
		const html = noticeIn('en', null, { ...MOVE, people: 1 });
		expect(html).toContain(t('room.publicMoveOne'));
		expect(html).not.toContain('role="timer"');
	});

	it('stays at none left once the time is up, until the server moves the room', () => {
		const t = translator('en');
		expect(noticeIn('en', MOVE.until + 2_000)).toContain(t('room.publicMoveIn', { seconds: 0 }));
	});
});
