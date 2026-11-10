// A game's screen drawn to HTML: the room's LIVE mark beside the way back while anyone in the room
// streams, in the band too, with its words for screen readers, in every language the app ships;
// and none while nobody does.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import GameScreen from './GameScreen.svelte';

/** The word the LIVE chip shows. */
const LIVE = /<span class="word[^"]*" aria-hidden="true">/;

function screenIn(locale: Locale, { live = false, band = false } = {}): string {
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
