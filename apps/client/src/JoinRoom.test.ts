// The panel over the plaza for a player in no room, drawn to HTML: why the last stay ended, in every
// language the app ships, read out as it shows.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import JoinRoom from './JoinRoom.svelte';
import type { StayEnd } from './rooms';

/** The panel as HTML, after a stay that ended as `ended` says, and no comments. */
function panelIn(locale: Locale, ended: StayEnd): string {
	const i18n: I18n = { locale, t: translator(locale), setLocale() {} };
	return render(JoinRoom, {
		props: {
			i18n,
			standing: { kind: 'none', ended },
			activity: false,
			onCreate() {},
			onJoin: async () => {},
			onActivity() {},
		},
	}).body.replace(/<!--.*?-->/g, '');
}

/** What the panel's alert says, as text. */
const alertOf = (html: string): string =>
	/<div [^>]*role="alert"[^>]*>(.*?)<\/div>/s
		.exec(html)?.[1]
		?.replace(/<[^>]+>/g, '')
		.trim() ?? '';

describe('the panel in no room', () => {
	it.each(LOCALES)('says the player left a room they left from elsewhere (%s)', (locale) => {
		expect(alertOf(panelIn(locale, 'room.left'))).toBe(translator(locale)('room.left'));
	});
});
