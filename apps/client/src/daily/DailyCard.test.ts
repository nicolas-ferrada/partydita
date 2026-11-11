// The Daily Trivia's card drawn to HTML: today's number, what it is, the streak where the player has
// one, and "Play", in English and from the Spanish texts; and nothing where the server has none,
// before it's known, or once today's play is finished.
import { translator, type Locale } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import DailyCard from './DailyCard.svelte';
import { statusAfter, type DailyCard as Card } from './dailyStatus';
import { RESULT, TODAY } from './fixtures';

const i18nIn = (locale: Locale) => ({ t: translator(locale) });
const es = translator('es');

function draw(card: Card, locale: Locale = 'en'): string {
	const status = { state: card, subscribe: (run: (value: Card) => void) => (run(card), () => {}) };
	return render(DailyCard, {
		props: { i18n: i18nIn(locale), status, onPlay: () => {} },
	})
		.body.replace(/<!--.*?-->/g, '')
		.replace(/\s+/g, ' ');
}

const text = (html: string) =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

describe('DailyCard', () => {
	it('shows today’s number, what it is, the streak and "Play"', () => {
		const html = draw({ kind: 'today', status: TODAY });
		expect(text(html)).toBe(
			'Daily Trivia #14 5 questions, the same for everyone. How many can you get? 🔥 Streak: 3 days Play',
		);
		expect(html).toMatch(/<section class="card[^"]*" aria-labelledby="[^"]+-title">/);
		expect(html).toMatch(/<button type="button"[^>]*>\s*Play\s*<\/button>/);
	});

	it('says it in Spanish', () => {
		const html = draw({ kind: 'today', status: TODAY }, 'es');
		expect(text(html)).toBe(
			[
				es('daily.number', { day: 14 }),
				es('daily.cardBody', { count: 5 }),
				es('daily.streak', { count: 3 }),
				es('daily.play'),
			].join(' '),
		);
	});

	it('says no streak where the player has none, and one day alone', () => {
		expect(text(draw({ kind: 'today', status: { ...TODAY, streak: 0 } }))).not.toContain('🔥');
		expect(text(draw({ kind: 'today', status: { ...TODAY, streak: 1 } }))).toContain(
			'🔥 Streak: 1 day Play',
		);
	});

	it('shows nothing where the server has none, before it’s known, or once today’s play is finished', () => {
		expect(text(draw({ kind: 'off' }))).toBe('');
		expect(text(draw({ kind: 'unknown' }))).toBe('');
		expect(text(draw({ kind: 'today', status: statusAfter(RESULT) }))).toBe('');
	});

	it('still offers a play started and not finished, which "Play" resumes', () => {
		const started = {
			...TODAY,
			played: { mask: 1, hits: 1, score: 900, streak: 4, step: 2, questions: [] },
		};
		expect(text(draw({ kind: 'today', status: started }))).toContain('Play');
	});
});
