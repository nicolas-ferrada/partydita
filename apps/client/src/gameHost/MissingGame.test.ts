// The card that says this version doesn't have a game the room names, drawn to HTML with the web's
// and Discord's ways to a version that has it, in English and Spanish, and with none.
import { LOCALES, translator, type Locale, type Platform } from '@partydita/core';
import { createDiscordPlatform } from '@partydita/discord';
import type { I18n } from '@partydita/ui';
import { createWebPlatform } from '@partydita/web';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import MissingGame from './MissingGame.svelte';

const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

// Never moves: the card never waits on Discord.
const STILL = { setTimeout: () => 0, clearTimeout() {} };

// The platforms' own, as the app gives them to the card.
const WEB = createWebPlatform().relaunch;
const DISCORD = createDiscordPlatform({
	clientId: undefined,
	query: new URLSearchParams(),
	timers: STILL,
}).relaunch;

function draw(relaunch: Platform['relaunch'], locale: Locale): string {
	return render(MissingGame, { props: { i18n: i18nIn(locale), relaunch, reached: true } }).body;
}

/** The words of `html`, as a screen reader hears them in order. */
const words = (html: string): string =>
	html
		.replace(/<!--.*?-->/gs, '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** Each button's words, in order. */
const buttons = (html: string): string[] =>
	[...html.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map(([, inside]) => words(inside ?? ''));

describe('the card of a game this version doesn’t have', () => {
	it.each<Locale>(['en', 'es'])('says to reload, with “Reload”, on the web (%s)', (locale) => {
		const t = translator(locale);
		const html = draw(WEB, locale);
		expect(words(html)).toBe(`${t('newVersion.missingGame')} ${t('newVersion.reload')}`);
		expect(buttons(html)).toEqual([t('newVersion.reload')]);
	});

	it.each<Locale>(['en', 'es'])(
		'says to close the activity and open it again, with “Close the activity”, in Discord (%s)',
		(locale) => {
			const t = translator(locale);
			const html = draw(DISCORD, locale);
			expect(words(html)).toBe(
				`${t('newVersion.missingGameReopen')} ${t('newVersion.closeActivity')}`,
			);
			expect(buttons(html)).toEqual([t('newVersion.closeActivity')]);
		},
	);

	it('ties the button to the line, which a screen reader hears with it', () => {
		const html = draw(WEB, 'en');
		const described = /aria-describedby="([^"]+)"/.exec(html)?.[1];
		const line = new RegExp(`id="${described ?? '-'}"[^>]*>\\s*<p[^>]*>([^<]*)</p>`).exec(html);
		expect(line?.[1]).toBe(translator('en')('newVersion.missingGame'));
	});

	it('only tells, as a status, where the platform has no way to a newer version', () => {
		const html = draw({ available: false }, 'en');
		expect(words(html)).toBe(translator('en')('game.missing'));
		expect(buttons(html)).toEqual([]);
		expect(html).toContain('role="status"');
	});
});
