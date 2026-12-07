// The error where the platform couldn't get ready, drawn to HTML with Discord's way out, in English
// and Spanish, under the brand's logo.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { createDiscordPlatform } from '@partydita/discord';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import PlatformFailed from './PlatformFailed.svelte';

const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

// Never moves: drawing the error never waits on Discord.
const STILL = { setTimeout: () => 0, clearTimeout() {} };

const { lifecycle } = createDiscordPlatform({
	clientId: undefined,
	query: new URLSearchParams(),
	timers: STILL,
});

function draw(locale: Locale): string {
	if (!lifecycle.available) throw new Error('the Discord lifecycle should be available');
	const t = translator(locale);
	return render(PlatformFailed, {
		props: {
			i18n: i18nIn(locale),
			platform: t('platform.discord'),
			failure: lifecycle.failure,
			onLeave() {},
		},
	}).body;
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

describe('the platform’s error', () => {
	it.each<Locale>(['en', 'es'])(
		'says it couldn’t connect, that something went wrong, to close the activity and open it again, with “Close the activity” (%s)',
		(locale) => {
			const t = translator(locale);
			const html = draw(locale);
			expect(words(html)).toBe(
				[
					t('status.error', { platform: t('platform.discord') }),
					t('platformFailed.title'),
					t('platformFailed.reopen'),
					t('newVersion.closeActivity'),
				].join(' '),
			);
			expect(buttons(html)).toEqual([t('newVersion.closeActivity')]);
		},
	);

	it('is a dialog that covers everything, named by its title and described by what to do', () => {
		const html = draw('en');
		expect(html).toContain('role="alertdialog"');
		expect(html).toContain('aria-modal="true"');
		const title = /<h2 id="([^"]+)"/.exec(html)?.[1];
		const hint = /<p class="hint[^"]*" id="([^"]+)"/.exec(html)?.[1];
		expect(hint).toBeDefined();
		expect(html).toContain(`aria-labelledby="${title}"`);
		expect(html).toContain(`aria-describedby="${hint}"`);
	});

	it('shows the brand’s logo first, named by the app’s name', () => {
		const html = draw('es');
		const logo = /<img class="logo[^"]*" src="[^"]+" alt="([^"]+)"/.exec(html);
		expect(logo?.[1]).toBe(translator('es')('app.name'));
		expect(html.indexOf('<img')).toBeLessThan(html.indexOf('<h2'));
	});
});
