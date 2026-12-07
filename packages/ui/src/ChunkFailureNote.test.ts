// What a place says where a chunk of its code didn't come, drawn to HTML in English and Spanish:
// with a newer build out, that a new version is ready, with the platform's relaunch in its words, or
// alone where the platform has none; otherwise, the place's words for a failed fetch, with "Try
// again". And the language switch's failure, which says the same through it.
import { LOCALES, translator, UNAVAILABLE, type Locale, type Platform } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ChunkFailureNote from './ChunkFailureNote.svelte';
import type { I18n } from './i18n.svelte';
import LanguageFailure from './LanguageFailure.svelte';

const i18nIn = (locale: Locale, failed: Partial<Pick<I18n, 'failed' | 'outdated'>> = {}): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
	...failed,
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

describe('a chunk’s failure', () => {
	it.each<Locale>(['en', 'es'])(
		'says a new version is ready, with the platform’s reload, and no “Try again” (%s)',
		(locale) => {
			const t = translator(locale);
			const html = render(ChunkFailureNote, {
				props: { i18n: i18nIn(locale), failed: 'outdated', relaunch: RELOAD, onRetry() {} },
			}).body;
			expect(html).toContain('role="alert"');
			expect(words(html)).toBe(`${t('newVersion.title')} ${t('newVersion.reload')}`);
			expect(buttons(html)).toEqual([t('newVersion.reload')]);
		},
	);

	it.each<Locale>(['en', 'es'])(
		'names closing the activity where that’s the way (%s)',
		(locale) => {
			const t = translator(locale);
			const html = render(ChunkFailureNote, {
				props: { i18n: i18nIn(locale), failed: 'outdated', relaunch: CLOSE, onRetry() {} },
			}).body;
			expect(buttons(html)).toEqual([t('newVersion.closeActivity')]);
		},
	);

	it('only tells where the platform has no way to the new version', () => {
		const html = render(ChunkFailureNote, {
			props: { i18n: i18nIn('en'), failed: 'outdated', relaunch: UNAVAILABLE, onRetry() {} },
		}).body;
		expect(words(html)).toBe(translator('en')('newVersion.title'));
		expect(buttons(html)).toEqual([]);
	});

	it.each<Locale>(['en', 'es'])('says it couldn’t connect, with “Try again” (%s)', (locale) => {
		const t = translator(locale);
		const html = render(ChunkFailureNote, {
			props: { i18n: i18nIn(locale), failed: 'offline', relaunch: RELOAD, onRetry() {} },
		}).body;
		expect(html).toContain('role="alert"');
		expect(words(html)).toBe(`${t('failure.offline')} ${t('failure.retry')}`);
		expect(buttons(html)).toEqual([t('failure.retry')]);
	});

	it('says the place’s own words where it has them, and only where it couldn’t connect', () => {
		const t = translator('en');
		const offline = { text: 'failure.unexpected', retry: true } as const;
		const props = { i18n: i18nIn('en'), relaunch: RELOAD, offline, onRetry() {} };
		expect(words(render(ChunkFailureNote, { props: { ...props, failed: 'offline' } }).body)).toBe(
			`${t('failure.unexpected')} ${t('failure.retry')}`,
		);
		expect(words(render(ChunkFailureNote, { props: { ...props, failed: 'outdated' } }).body)).toBe(
			`${t('newVersion.title')} ${t('newVersion.reload')}`,
		);
	});
});

describe('a switch of language that failed', () => {
	it('says nothing while none did', () => {
		const html = render(LanguageFailure, { props: { i18n: i18nIn('en'), relaunch: RELOAD } }).body;
		expect(words(html)).toBe('');
	});

	it.each<Locale>(['en', 'es'])('says its texts couldn’t come, with “Try again” (%s)', (locale) => {
		const t = translator(locale);
		const html = render(LanguageFailure, {
			props: { i18n: i18nIn(locale, { failed: 'es' }), relaunch: RELOAD },
		}).body;
		expect(words(html)).toBe(`${t('language.failed')} ${t('failure.retry')}`);
	});

	it.each<Locale>(['en', 'es'])(
		'says a new version is ready where a newer build took them away (%s)',
		(locale) => {
			const t = translator(locale);
			const html = render(LanguageFailure, {
				props: { i18n: i18nIn(locale, { failed: 'es', outdated: true }), relaunch: RELOAD },
			}).body;
			expect(words(html)).toBe(`${t('newVersion.title')} ${t('newVersion.reload')}`);
			expect(buttons(html)).toEqual([t('newVersion.reload')]);
		},
	);
});
