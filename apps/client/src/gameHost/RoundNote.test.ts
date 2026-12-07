// What the app says in a round's place while the round's game isn't there, drawn to HTML: that it
// loads, that it failed to, with "Try again", that a new version is ready, with the platform's
// relaunch, where a newer build took its module away, and the card of a game this version doesn't
// have, with the platform's way to the new version where it has one, in English and Spanish; and
// nothing once its game came. How long its shape stays is the wait's (`Wait`, on core's
// `createWait`).
import { LOCALES, translator, type Locale, type Platform } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import RoundNote from './RoundNote.svelte';
import type { RoundNote as Note } from './rounds';
import { createStore } from './store';

const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

const RELOAD: Platform['relaunch'] = {
	available: true,
	label: 'newVersion.reload',
	missingGame: 'newVersion.missingGame',
	run() {},
};

const CLOSE: Platform['relaunch'] = {
	available: true,
	label: 'newVersion.closeActivity',
	missingGame: 'newVersion.missingGameReopen',
	run() {},
};

function draw(note: Note, locale: Locale = 'en', relaunch: Platform['relaunch'] = RELOAD): string {
	return render(RoundNote, {
		props: { i18n: i18nIn(locale), note: createStore(note), retry() {}, show() {}, relaunch },
	}).body.replace(/<!--.*?-->/gs, '');
}

/** The words of `html`, as a screen reader hears them in order. */
const words = (html: string): string =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** Each button's words, in order. */
const buttons = (html: string): string[] =>
	[...html.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map(([, inside]) => words(inside ?? ''));

describe('a round’s note', () => {
	it.each<Locale>(['en', 'es'])('says the round’s game is loading, as a status (%s)', (locale) => {
		const t = translator(locale);
		const html = draw('loading', locale);
		expect(html).toContain('role="status"');
		expect(words(html)).toBe(t('game.loading'));
		expect(buttons(html)).toEqual([]);
	});

	it.each<Locale>(['en', 'es'])(
		'says a new version is ready, with the platform’s relaunch and no “Try again”, where a newer build took its module away (%s)',
		(locale) => {
			const t = translator(locale);
			const html = draw('outdated', locale);
			expect(html).toContain('role="alert"');
			expect(words(html)).toBe(`${t('newVersion.title')} ${t('newVersion.reload')}`);
			expect(buttons(html)).toEqual([t('newVersion.reload')]);
			expect(buttons(draw('outdated', locale, CLOSE))).toEqual([t('newVersion.closeActivity')]);
		},
	);

	it.each<Locale>(['en', 'es'])('says its game failed to load, with “Try again” (%s)', (locale) => {
		const t = translator(locale);
		const html = draw('failed', locale);
		expect(html).toContain('role="alert"');
		expect(words(html)).toBe(`${t('game.loadFailed')} ${t('failure.retry')}`);
		expect(buttons(html)).toEqual([t('failure.retry')]);
	});

	it.each<Locale>(['en', 'es'])(
		'shows the card of a game this version doesn’t have, in the platform’s words, with its way to a version that has it (%s)',
		(locale) => {
			const t = translator(locale);
			const html = draw('missing', locale);
			expect(html).toContain('role="status"');
			expect(words(html)).toBe(`${t('newVersion.missingGame')} ${t('newVersion.reload')}`);
			expect(buttons(html)).toEqual([t('newVersion.reload')]);
			const closing = draw('missing', locale, CLOSE);
			expect(words(closing)).toBe(
				`${t('newVersion.missingGameReopen')} ${t('newVersion.closeActivity')}`,
			);
			expect(buttons(closing)).toEqual([t('newVersion.closeActivity')]);
		},
	);

	it('says nothing of its own once its game came, which shows in its place', () => {
		const html = draw('came');
		expect(words(html)).toBe('');
		expect(html).not.toContain('role=');
	});

	it('shows the card with no button where the platform has no way to the new version', () => {
		const html = draw('missing', 'en', { available: false });
		expect(words(html)).toBe(translator('en')('game.missing'));
		expect(buttons(html)).toEqual([]);
	});
});
