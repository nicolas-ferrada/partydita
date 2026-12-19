// Streamer mode's sheet, drawn to HTML: a sheet named "Streamer mode", the mode's switch and its
// line, and while it's off a picture of where the card goes, and while it's on, under "Secret
// card", the card face down and a switch for each game with secrets, named by the game, on while
// its secrets go into the card. The pictures are only a look, which screen readers skip.
import { LOCALES, translator, UNAVAILABLE, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { GAMES, secretCardGames } from './gameHost/registry';
import { createSecretGames, type SecretGames } from './secretGames';
import { createStreamerMode } from './streamerMode';
import StreamerSheet from './StreamerSheet.svelte';

function sheetIn(
	locale: Locale,
	on: boolean,
	secrets: SecretGames = createSecretGames(UNAVAILABLE),
) {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	const mode = createStreamerMode(UNAVAILABLE);
	mode.set(on);
	return render(StreamerSheet, {
		props: {
			i18n,
			mode,
			onTurn: (next: boolean) => mode.set(next),
			secrets,
			games: secretCardGames(GAMES),
			onClose() {},
		},
	}).body.replace(/<!--.*?-->/g, '');
}

/** Each switch the sheet draws: the words that name it and whether it's on. */
const switchesIn = (html: string) =>
	[
		...html.matchAll(
			/<button[^>]*role="switch"[^>]*aria-checked="(true|false)"[^>]*aria-labelledby="([^"]+)"/g,
		),
	].map(([, checked, title]) => ({
		name: new RegExp(`id="${title}"[^>]*>([^<]*)<`).exec(html)?.[1],
		on: checked === 'true',
	}));

/** What screen readers skip: every part hidden from them, with what it holds. */
const hiddenIn = (html: string) =>
	[...html.matchAll(/<div[^>]*aria-hidden="true"[^>]*>([\s\S]*?)<\/div>/g)].map(([, inside]) =>
		(inside ?? '').replace(/<[^>]+>/g, ' '),
	);

describe('streamer mode’s sheet', () => {
	it.each(LOCALES)('is a sheet named "Streamer mode", with Close, in %s', (locale) => {
		const t = translator(locale);
		const html = sheetIn(locale, false);
		expect(html).toMatch(new RegExp(`<h2[^>]*>${t('streamer.title')}</h2>`));
		expect(html).toContain(`aria-label="${t('streamer.close')}"`);
	});

	it.each(LOCALES)(
		'has the mode’s switch, said more of by its line, and only a picture while it’s off, in %s',
		(locale) => {
			const t = translator(locale);
			const html = sheetIn(locale, false);
			expect(switchesIn(html)).toEqual([{ name: t('streamer.title'), on: false }]);
			const line = /role="switch"[^>]*aria-describedby="([^"]+)"/.exec(html)?.[1];
			expect(html).toContain(`<p id="${line ?? ''}" class="line`);
			expect(html).toContain(`>${t('streamer.hint')}</p>`);
			expect(html).not.toContain(t('streamer.secretGames'));
			expect(html).not.toContain('role="group"');
			// The picture names the card, for the eyes alone.
			expect(hiddenIn(html).some((inside) => inside.includes(t('streamer.secretCard')))).toBe(true);
		},
	);

	it.each(LOCALES)(
		'lists each game with secrets under "Secret card" while the mode is on, every one on, in %s',
		(locale) => {
			const t = translator(locale);
			const html = sheetIn(locale, true);
			const names = secretCardGames(GAMES).map(({ entry }) => entry.name[locale]);
			expect(names).toHaveLength(4);
			expect(switchesIn(html)).toEqual([
				{ name: t('streamer.title'), on: true },
				...names.map((name) => ({ name, on: true })),
			]);
			const group =
				/<div[^>]*role="group"[^>]*aria-labelledby="([^"]+)"[^>]*aria-describedby="([^"]+)"/.exec(
					html,
				);
			expect(html).toContain(`<h3 id="${group?.[1] ?? ''}"`);
			expect(html).toContain(`>${t('streamer.secretCard')}</h3>`);
			expect(html).toContain(`<p id="${group?.[2] ?? ''}" class="small`);
			expect(html).toContain(`>${t('streamer.secretGames')}</p>`);
			// The card face down, as a game shows it, for the eyes alone.
			expect(hiddenIn(html).some((inside) => inside.includes(t('kit.secretDown')))).toBe(true);
		},
	);

	it('shows off the switch of a game whose secrets the player shows', () => {
		const secrets = createSecretGames(UNAVAILABLE);
		const [, second] = secretCardGames(GAMES);
		secrets.set(second?.id ?? '', false);
		expect(switchesIn(sheetIn('en', true, secrets)).map(({ on }) => on)).toEqual([
			true,
			true,
			false,
			true,
			true,
		]);
	});
});
