// A game's screen drawn to HTML: the room's LIVE mark beside the way back while anyone in the room
// streams, in the band too, with its words for screen readers, in every language the app ships;
// and none while nobody does. And how many are in the room's audience, before the sound's button,
// while anyone is.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import GameScreen from './GameScreen.svelte';

/** The word the LIVE chip shows. */
const LIVE = /<span class="word[^"]*" aria-hidden="true">/;

function screenIn(locale: Locale, { live = false, band = false, audience = 0 } = {}): string {
	const i18n: I18n = { locale, t: translator(locale), setLocale() {} };
	return render(GameScreen, {
		props: {
			i18n,
			host: { attach: () => () => {}, retry() {} },
			state: { kind: 'playing', table: 'games' },
			shown: true,
			band,
			canHide: true,
			plazaHidden: false,
			live,
			audience,
			muted: false,
			soundOpen: false,
			onBack() {},
			onTogglePlaza() {},
			onSound() {},
		},
	}).body.replace(/<!--.*?-->/g, '');
}

/** The way back and what's beside it, as HTML. */
const leadOf = (html: string): string =>
	/<div class="lead[^"]*">(.*?)<div class="end/s.exec(html)?.[1] ?? '';

describe('a game’s screen', () => {
	it('marks the room as live beside the way back while anyone streams, the band too', () => {
		for (const band of [false, true]) {
			const lead = leadOf(screenIn('en', { live: true, band }));
			expect(lead).toMatch(LIVE);
			expect(lead.indexOf(translator('en')('table.back'))).toBeLessThan(lead.search(LIVE));
		}
	});

	it('has no mark while nobody streams', () => {
		expect(screenIn('en')).not.toMatch(LIVE);
		expect(screenIn('en', { band: true })).not.toMatch(LIVE);
	});

	it.each(LOCALES)('shows its word and says the room is live in words, in %s', (locale) => {
		const t = translator(locale);
		const lead = leadOf(screenIn(locale, { live: true }));
		expect(lead).toContain(`aria-hidden="true">${t('live.chip')}</span>`);
		expect(lead).toContain(`>${t('live.roomLabel')}</span>`);
	});
});

/** What goes before the sound's button, as HTML. */
const endOf = (html: string): string =>
	/<div class="end[^"]*">(.*?)<button type="button" class="sound/s.exec(html)?.[1] ?? '';

describe('a game’s screen with an audience', () => {
	it.each(LOCALES)(
		'shows how many are in it before the sound’s button, and says it in words, in %s',
		(locale) => {
			const t = translator(locale);
			for (const band of [false, true]) {
				const end = endOf(screenIn(locale, { audience: 7, band }));
				expect(end).toContain('<svg');
				expect(end).toContain('<span aria-hidden="true">7</span>');
				expect(end).toContain(`>${t('roomAudience.count', { count: 7 })}</span>`);
			}
		},
	);

	it('shows nothing of it while nobody is in it', () => {
		expect(endOf(screenIn('en', { audience: 0 })).trim()).toBe('');
		expect(endOf(screenIn('en', { audience: 0, band: true })).trim()).toBe('');
	});
});
