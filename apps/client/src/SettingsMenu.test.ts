// The settings menu, drawn to HTML: "Settings", its title, over the graphics choices and the sound's
// levels, each its own group, and the sound's level one setting with the game's sound menu, which
// the device keeps; and at its foot, under Close, the build's version and commit.
import {
	LOCALES,
	preferenceStorage,
	translator,
	type KeyValueStore,
	type Locale,
} from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { GRAPHICS, GRAPHICS_NAMES } from './graphics';
import { createGraphicsSetting } from './graphicsSetting.svelte';
import SettingsMenu from './SettingsMenu.svelte';
import SoundMenu from './sound/SoundMenu.svelte';
import { VOLUME_NAMES, VOLUMES } from './sound/volume';
import { createVolumeSetting, type VolumeSetting } from './sound/volumeSetting.svelte';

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

const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });

const clean = (html: string) => html.replace(/<!--.*?-->/g, '');

const BUILD = { version: '0.58.0', commit: 'a1b2c3d' };

function settingsIn(locale: Locale, volume: VolumeSetting) {
	const storage = deviceStorage();
	return clean(
		render(SettingsMenu, {
			props: {
				i18n: i18nIn(locale),
				graphics: createGraphicsSetting(storage),
				volume,
				build: BUILD,
				onClose() {},
			},
		}).body,
	);
}

function soundMenuIn(locale: Locale, volume: VolumeSetting) {
	return clean(render(SoundMenu, { props: { i18n: i18nIn(locale), volume, onClose() {} } }).body);
}

/** Each group the HTML draws: its name, and each choice's name and whether it's picked. */
const groupsIn = (html: string) =>
	[...html.matchAll(/<fieldset[^>]*>\s*<legend[^>]*>([^<]*)<\/legend>([\s\S]*?)<\/fieldset>/g)].map(
		([, name, choices]) => ({
			name,
			choices: [...(choices ?? '').matchAll(/<input([^>]*)\/?>\s*<span[^>]*>([^<]*)<\/span>/g)].map(
				([, input, label]) => ({ label, picked: /\schecked(\s|=|$)/.test(input ?? '') }),
			),
		}),
	);

describe('the settings menu', () => {
	it.each(LOCALES)('is a dialog named "Settings", in %s', (locale) => {
		const t = translator(locale);
		const html = settingsIn(locale, createVolumeSetting(deviceStorage()));
		const title = /<div[^>]*role="dialog"[^>]*aria-labelledby="([^"]+)"/.exec(html)?.[1];
		expect(title).toBeDefined();
		expect(html).toContain(`<h2 id="${title ?? ''}"`);
		expect(html).toContain(`>${t('settings.title')}</h2>`);
		expect(html).toContain(`>${t('settings.close')}</`);
	});

	it.each(LOCALES)('has the graphics choices, then the sound’s levels, in %s', (locale) => {
		const t = translator(locale);
		const volume = createVolumeSetting(deviceStorage());
		expect(groupsIn(settingsIn(locale, volume))).toEqual([
			{
				name: t('graphics.title'),
				choices: GRAPHICS.map((choice) => ({
					label: t(GRAPHICS_NAMES[choice]),
					picked: choice === 'auto',
				})),
			},
			{
				name: t('sound.title'),
				choices: VOLUMES.map((level) => ({
					label: t(VOLUME_NAMES[level]),
					picked: level === volume.current,
				})),
			},
		]);
	});

	it.each(LOCALES)(
		'ends with the build’s version and commit, as text under Close, in %s',
		(locale) => {
			const t = translator(locale);
			const html = settingsIn(locale, createVolumeSetting(deviceStorage()));
			const label = t('settings.version', BUILD);
			expect(label).toContain('0.58.0');
			expect(label).toContain('a1b2c3d');
			// The panel's last element, after the Close button: a paragraph, which no focus stops at.
			expect(html).toMatch(
				new RegExp(
					`>${t('settings.close')}</button>\\s*<p[^>]*>${label.replace(/[.()]/g, '\\$&')}</p>\\s*</div>\\s*$`,
				),
			);
		},
	);

	it('words it as "Version 0.58.0 (a1b2c3d)" in English', () => {
		expect(translator('en')('settings.version', BUILD)).toBe('Version 0.58.0 (a1b2c3d)');
	});

	it.each(VOLUMES)(
		'shows %s as the game’s sound menu does, one setting the device keeps',
		(level) => {
			const storage = deviceStorage();
			const volume = createVolumeSetting(storage);
			volume.set(level);
			const picked = (html: string) =>
				groupsIn(html)
					.at(-1)
					?.choices.filter((choice) => choice.picked)
					.map((choice) => choice.label);
			const name = translator('en')(VOLUME_NAMES[level]);
			expect(picked(settingsIn('en', volume))).toEqual([name]);
			expect(picked(soundMenuIn('en', volume))).toEqual([name]);
			// The next page on this device starts on it.
			expect(createVolumeSetting(storage).current).toBe(level);
		},
	);
});
