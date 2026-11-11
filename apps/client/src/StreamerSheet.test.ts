// The camera's sheet, drawn to HTML: the mode's switch, and while it's on, under "Secret card", a
// switch for each game with secrets, named by the game, on while its secrets go into the card.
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
	const i18n: I18n = { locale, t: translator(locale), setLocale() {} };
	const mode = createStreamerMode(UNAVAILABLE);
	mode.set(on);
	return render(StreamerSheet, {
		props: { i18n, mode, secrets, games: secretCardGames(GAMES), onClose() {} },
	}).body.replace(/<!--.*?-->/g, '');
}

/** Each switch the sheet draws: its name and whether it's on. */
const switchesIn = (html: string) =>
	[
		...html.matchAll(
			/<button[^>]*role="switch"[^>]*aria-checked="(true|false)"[^>]*>\s*<span[^>]*class="label[^"]*"[^>]*>([^<]*)<\/span>/g,
		),
	].map(([, checked, name]) => ({ name, on: checked === 'true' }));

describe('the camera’s sheet', () => {
	it.each(LOCALES)('has only the mode’s switch while the mode is off, in %s', (locale) => {
		const t = translator(locale);
		const html = sheetIn(locale, false);
		expect(switchesIn(html)).toEqual([{ name: t('streamer.title'), on: false }]);
		expect(html).not.toContain(t('streamer.secretCard'));
		expect(html).not.toContain(t('streamer.secretGames'));
	});

	it.each(LOCALES)(
		'lists each game with secrets under "Secret card" while the mode is on, every one on, in %s',
		(locale) => {
			const t = translator(locale);
			const html = sheetIn(locale, true);
			const names = secretCardGames(GAMES).map(({ entry }) => entry.name[locale]);
			expect(names).toHaveLength(3);
			expect(switchesIn(html)).toEqual([
				{ name: t('streamer.title'), on: true },
				...names.map((name) => ({ name, on: true })),
			]);
			const group =
				/<div[^>]*role="group"[^>]*aria-labelledby="([^"]+)"[^>]*aria-describedby="([^"]+)"/.exec(
					html,
				);
			expect(html).toContain(`id="${group?.[1] ?? ''}" class="heading`);
			expect(html).toContain(`>${t('streamer.secretCard')}</h2>`);
			expect(html).toContain(`id="${group?.[2] ?? ''}" class="line`);
			expect(html).toContain(`>${t('streamer.secretGames')}</p>`);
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
		]);
	});
});
