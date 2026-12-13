// The settings drawn to HTML: a sheet named "Settings", a row for the language, the sound, the
// graphics and, where the browser can draw it, the interface's size, each saying what it's set to
// and opening its choices, the sound one setting with the
// game's sound menu, which the device keeps; streamer mode's row for a signed-in player alone, its
// switch beside the words that open its settings; the community's link; and at its foot, the
// terms' links and the build's version and commit.
import {
	LOCALES,
	localeName,
	preferenceStorage,
	translator,
	UNAVAILABLE,
	type KeyValueStore,
	type Locale,
} from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { COMMUNITY_INVITE } from './communityLinks';
import { GAMES, secretCardGames } from './gameHost/registry';
import { GRAPHICS_NAMES } from './graphics';
import { createGraphicsSetting } from './graphicsSetting.svelte';
import {
	createInterfaceSizeSetting,
	type InterfaceSizeSetting,
} from './interfaceSizeSetting.svelte';
import { DISCORD_SYMBOL } from './marks/marks';
import type { WaysState } from './publicWays';
import { createSecretGames } from './secretGames';
import SettingsMenu from './SettingsMenu.svelte';
import SoundMenu from './sound/SoundMenu.svelte';
import { VOLUME_NAMES, VOLUMES } from './sound/volume';
import { createVolumeSetting, type VolumeSetting } from './sound/volumeSetting.svelte';
import { createStreamerMode } from './streamerMode';

/** The device's storage, kept in memory. */
function deviceStorage() {
	const items = new Map<string, string>();
	const store: KeyValueStore = {
		getItem: (key) => items.get(key) ?? null,
		setItem: (key, value) => {
			items.set(key, value);
		},
	};
	return preferenceStorage(() => store);
}

const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

const clean = (html: string) => html.replace(/<!--.*?-->/g, '');

const BUILD = { version: '0.58.0', commit: 'a1b2c3d' };

/** In no public room: the settings offer no way to one. */
const OUT_OF_PUBLIC: WaysState = { streaming: false };

function settingsIn(
	locale: Locale,
	{
		volume,
		streaming,
		size,
	}: { volume?: VolumeSetting; streaming?: boolean; size?: InterfaceSizeSetting } = {},
) {
	const storage = deviceStorage();
	const mode = createStreamerMode(UNAVAILABLE);
	mode.set(streaming ?? false);
	return clean(
		render(SettingsMenu, {
			props: {
				i18n: i18nIn(locale),
				relaunch: UNAVAILABLE,
				graphics: createGraphicsSetting(storage),
				size,
				volume: volume ?? createVolumeSetting(storage),
				build: BUILD,
				streamer:
					streaming === undefined
						? undefined
						: {
								mode,
								turn: (next: boolean) => mode.set(next),
								secrets: createSecretGames(UNAVAILABLE),
								games: secretCardGames(GAMES),
							},
				community: { invite: COMMUNITY_INVITE, open: undefined },
				openPage: undefined,
				ways: {
					subscribe: (run: (state: WaysState) => void) => (run(OUT_OF_PUBLIC), () => {}),
					state: OUT_OF_PUBLIC,
					go: () => Promise.resolve(undefined),
				},
				claimBack: () => () => {},
				onClose() {},
			},
		}).body,
	);
}

function soundMenuIn(locale: Locale, volume: VolumeSetting) {
	return clean(render(SoundMenu, { props: { i18n: i18nIn(locale), volume, onClose() {} } }).body);
}

/** Each row's button that opens a setting's choices: which, its title and the value it says. */
const settingRows = (html: string) =>
	[...html.matchAll(/<button id="[^"]*-(\w+)"[^>]*>([\s\S]*?)<\/button>/g)].map(
		([, which, inside]) => ({
			which,
			title: /class="title[^"]*"[^>]*>([^<]*)</.exec(inside ?? '')?.[1],
			value: /class="value[^"]*"[^>]*>([^<]*)</.exec(inside ?? '')?.[1],
		}),
	);

describe('the settings', () => {
	it.each(LOCALES)('is a sheet named "Settings", with Close, in %s', (locale) => {
		const t = translator(locale);
		const html = settingsIn(locale);
		const title = /<div[^>]*role="dialog"[^>]*aria-labelledby="([^"]+)"/.exec(html)?.[1];
		expect(title).toBeDefined();
		expect(html).toContain(`<h2 id="${title ?? ''}"`);
		expect(html).toContain(`>${t('settings.title')}</h2>`);
		expect(html).toContain(`aria-label="${t('settings.close')}"`);
	});

	it.each(LOCALES)(
		'has the language, the sound and the graphics, each saying what it’s set to, in %s',
		(locale) => {
			const t = translator(locale);
			const volume = createVolumeSetting(deviceStorage());
			expect(settingRows(settingsIn(locale, { volume }))).toEqual([
				{ which: 'language', title: t('language.label'), value: localeName(locale) },
				{ which: 'sound', title: t('sound.title'), value: t(VOLUME_NAMES[volume.current]) },
				{ which: 'graphics', title: t('graphics.title'), value: t(GRAPHICS_NAMES.auto) },
			]);
		},
	);

	it.each(LOCALES)(
		'has the interface’s size after them, where the browser can draw it, as a share, in %s',
		(locale) => {
			const t = translator(locale);
			const size = createInterfaceSizeSetting(
				deviceStorage(),
				() => true,
				() => {},
			);
			size.set(1.5);
			expect(settingRows(settingsIn(locale, { size })).slice(3)).toEqual([
				{
					which: 'size',
					title: t('size.title'),
					value: new Intl.NumberFormat(locale, { style: 'percent' }).format(1.5),
				},
			]);
		},
	);

	it.each(LOCALES)('leaves streamer mode out for whoever isn’t signed in, in %s', (locale) => {
		const html = settingsIn(locale);
		expect(html).not.toContain('role="switch"');
		expect(html).not.toContain(`>${translator(locale)('streamer.title')}<`);
	});

	it.each([false, true])(
		'has streamer mode’s switch beside the words that open it, on: %s',
		(streaming) => {
			const t = translator('en');
			const html = settingsIn('en', { streaming });
			const toggle = /<button[^>]*role="switch"[^>]*>/.exec(html)?.[0] ?? '';
			expect(toggle).toContain(`aria-checked="${streaming}"`);
			const title = /aria-labelledby="([^"]+)"/.exec(toggle)?.[1];
			expect(html).toMatch(new RegExp(`id="${title}"[^>]*>${t('streamer.title')}<`));
			// The words that open it, a button of their own before the switch, which they name.
			const words = settingRows(html).find(({ which }) => which === 'streamer');
			expect(words).toEqual({ which: 'streamer', title: t('streamer.title'), value: undefined });
			expect(html.indexOf(`id="${title}"`)).toBeLessThan(html.indexOf('role="switch"'));
		},
	);

	it.each(LOCALES)(
		'leads to the community in a new tab, after Discord’s symbol, in %s',
		(locale) => {
			const html = settingsIn(locale);
			const link =
				new RegExp(`<a[^>]*href="${COMMUNITY_INVITE}"[^>]*>.*?</a>`, 's').exec(html)?.[0] ?? '';
			expect(link).toContain('target="_blank"');
			expect(link).toContain(`>${translator(locale)('community.join')}</span>`);
			// Discord's own symbol, which a screen reader skips, before the words.
			expect(link).toContain(`src="${DISCORD_SYMBOL}" alt=""`);
			expect(link.indexOf(DISCORD_SYMBOL)).toBeLessThan(
				link.indexOf(translator(locale)('community.join')),
			);
		},
	);

	it.each(LOCALES)(
		'ends with the terms’ links and the build’s version and commit, as text, in %s',
		(locale) => {
			const t = translator(locale);
			const html = settingsIn(locale);
			const label = t('settings.version', BUILD);
			expect(label).toContain('0.58.0');
			expect(label).toContain('a1b2c3d');
			expect(html).toContain(`href="/terms?lang=${locale}"`);
			expect(html).toContain(`href="/privacy?lang=${locale}"`);
			// After the links, a paragraph, which no focus stops at, and nothing after it but the
			// sheet's own ends, its fade among them.
			expect(html.indexOf(`/privacy?lang=${locale}`)).toBeLessThan(html.indexOf(label));
			expect(html).toMatch(
				new RegExp(
					`<p[^>]*>${label.replace(/[.()]/g, '\\$&')}</p>\\s*</div>\\s*</div>\\s*</div>\\s*<div class="more[^"]*"></div>\\s*</div>\\s*$`,
				),
			);
		},
	);

	it('words it as "Version 0.58.0 (a1b2c3d)" in English', () => {
		expect(translator('en')('settings.version', BUILD)).toBe('Version 0.58.0 (a1b2c3d)');
	});

	it.each(VOLUMES)(
		'says %s as the game’s sound menu picks it, one setting the device keeps',
		(level) => {
			const storage = deviceStorage();
			const volume = createVolumeSetting(storage);
			volume.set(level);
			const name = translator('en')(VOLUME_NAMES[level]);
			expect(settingRows(settingsIn('en', { volume }))[1]?.value).toBe(name);
			// Each level's radio and the name of the row drawn for it.
			const picked = [
				...soundMenuIn('en', volume).matchAll(
					/<input([^>]*)\/?>[\s\S]*?<span class="name[^"]*"[^>]*>([^<]*)<\/span>/g,
				),
			]
				.filter(([, input]) => /\schecked(\s|=|$)/.test(input ?? ''))
				.map(([, , label]) => label);
			expect(picked).toEqual([name]);
			// The next page on this device starts on it.
			expect(createVolumeSetting(storage).current).toBe(level);
		},
	);
});
