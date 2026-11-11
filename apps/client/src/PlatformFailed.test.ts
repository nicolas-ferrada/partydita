// The error where the platform couldn't get ready, drawn to HTML with Discord's way out, in English
// and Spanish.
import { translator, type Locale } from '@partydita/core';
import { createDiscordPlatform } from '@partydita/discord';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import PlatformFailed from './PlatformFailed.svelte';

const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });

// Never moves: drawing the error never waits on Discord.
const STILL = { setTimeout: () => 0, clearTimeout() {} };

const { lifecycle } = createDiscordPlatform({
	clientId: undefined,
	query: new URLSearchParams(),
	timers: STILL,
});

function draw(locale: Locale): string {
	if (!lifecycle.available) throw new Error('the Discord lifecycle should be available');
	return render(PlatformFailed, {
		props: { i18n: i18nIn(locale), failure: lifecycle.failure, onLeave() {} },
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
		'says something went wrong, to close the activity and open it again, with “Close the activity” (%s)',
		(locale) => {
			const t = translator(locale);
			const html = draw(locale);
			expect(words(html)).toBe(
				`${t('platformFailed.title')} ${t('platformFailed.reopen')} ${t('newVersion.closeActivity')}`,
			);
			expect(buttons(html)).toEqual([t('newVersion.closeActivity')]);
		},
	);

	it('is a dialog that covers everything, named by its title and described by what to do', () => {
		const html = draw('en');
		expect(html).toContain('role="alertdialog"');
		expect(html).toContain('aria-modal="true"');
		const title = /<h2 id="([^"]+)"/.exec(html)?.[1];
		const hint = /<p id="([^"]+)"/.exec(html)?.[1];
		expect(html).toContain(`aria-labelledby="${title}"`);
		expect(html).toContain(`aria-describedby="${hint}"`);
	});
});
