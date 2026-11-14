// The Daily Trivia's chip drawn to HTML: its calendar and title, which name it, before today's play
// and for a play left halfway; once today's play is finished, a check, and the name that says so,
// its title first; in English and from the Spanish texts; and nothing where the server has none, or
// before it's known.
import { translator, type Locale } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import DailyChip from './DailyChip.svelte';
import { statusAfter, type DailyCard as Card } from './dailyStatus';
import { HALFWAY, RESULT, TODAY } from './fixtures';

const en = translator('en');
const es = translator('es');

function draw(card: Card, locale: Locale = 'en', open = false): string {
	const status = { state: card, subscribe: (run: (value: Card) => void) => (run(card), () => {}) };
	return render(DailyChip, {
		props: { i18n: { t: translator(locale) }, status, open, onPlay: () => {} },
	})
		.body.replace(/<!--.*?-->/g, '')
		.replace(/\s+/g, ' ');
}

const text = (html: string) =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** The icons the chip draws, by their paths' first one. */
const icons = (html: string) => [...html.matchAll(/<path d="([^"]+)"/g)].map(([, d]) => d);
const CHECK = 'M20 6 9 17l-5-5';

describe('DailyChip', () => {
	it('is one button with the calendar and the title, named by them, before today’s play', () => {
		const html = draw({ kind: 'today', status: TODAY });
		expect(text(html)).toBe(en('daily.title'));
		expect(html.match(/<button/g)).toHaveLength(1);
		expect(html).toMatch(/<button type="button" class="daily-chip[^"]*"/);
		expect(html).not.toContain('aria-label=');
		expect(html).toContain('aria-haspopup="dialog"');
		expect(html).toContain('aria-expanded="false"');
		expect(icons(html)).not.toContain(CHECK);
	});

	it('says its screen is open while it is', () => {
		expect(draw({ kind: 'today', status: TODAY }, 'en', true)).toContain('aria-expanded="true"');
	});

	it('shows a check once today’s play is finished, and says so, its title first', () => {
		const html = draw({ kind: 'today', status: statusAfter(RESULT) });
		expect(text(html)).toBe(en('daily.title'));
		expect(icons(html)).toContain(CHECK);
		expect(html).toContain(`aria-label="${en('daily.chipPlayed')}"`);
		expect(en('daily.chipPlayed').startsWith(en('daily.title'))).toBe(true);
	});

	it('shows no check for a play left halfway', () => {
		const html = draw({ kind: 'today', status: HALFWAY });
		expect(icons(html)).not.toContain(CHECK);
		expect(html).not.toContain('aria-label=');
	});

	it('says it in Spanish', () => {
		expect(text(draw({ kind: 'today', status: TODAY }, 'es'))).toBe(es('daily.title'));
		const played = draw({ kind: 'today', status: statusAfter(RESULT) }, 'es');
		expect(played).toContain(`aria-label="${es('daily.chipPlayed')}"`);
		expect(es('daily.chipPlayed').startsWith(es('daily.title'))).toBe(true);
	});

	it('shows nothing where the server has none, or before it’s known', () => {
		expect(draw({ kind: 'off' }).trim()).toBe('');
		expect(draw({ kind: 'unknown' }).trim()).toBe('');
	});
});
