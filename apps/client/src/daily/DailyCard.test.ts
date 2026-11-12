// The Daily Trivia's card drawn to HTML: today's number, what it is, the streak where the player has
// one, and "Answer", never "Play", the name of the plaza's own beside it; once today's play is
// finished, the grid, the hits, points and streak, and "See my result"; for a play left halfway, the grid with the rest still to play, how far it got and
// "Continue"; in English and from the Spanish texts; and nothing where the server has none, or
// before it's known.
import { translator, type Locale } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import DailyCard from './DailyCard.svelte';
import { statusAfter, type DailyCard as Card } from './dailyStatus';
import { HALFWAY, RESULT, squares, TODAY } from './fixtures';

const i18nIn = (locale: Locale) => ({ t: translator(locale) });
const en = translator('en');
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
	it('shows today’s number, what it is, the streak and "Answer", never "Play"', () => {
		const html = draw({ kind: 'today', status: TODAY });
		expect(text(html)).toBe(
			'Daily Trivia #14 5 questions, the same for everyone. How many can you get? 🔥 Streak: 3 days Answer',
		);
		expect(html).toMatch(/<section class="card[^"]*" aria-labelledby="[^"]+-title">/);
		expect(html).toMatch(/<button type="button"[^>]*>\s*Answer\s*<\/button>/);
		expect(text(html)).not.toContain(en('daily.play'));
	});

	it('says it in Spanish', () => {
		const html = draw({ kind: 'today', status: TODAY }, 'es');
		expect(text(html)).toBe(
			[
				es('daily.number', { day: 14 }),
				es('daily.cardBody', { count: 5 }),
				es('daily.streak', { count: 3 }),
				es('daily.cardStart'),
			].join(' '),
		);
	});

	it('says no streak where the player has none, and one day alone', () => {
		expect(text(draw({ kind: 'today', status: { ...TODAY, streak: 0 } }))).not.toContain('🔥');
		expect(text(draw({ kind: 'today', status: { ...TODAY, streak: 1 } }))).toContain(
			'🔥 Streak: 1 day Answer',
		);
	});

	it('shows nothing where the server has none, or before it’s known', () => {
		expect(text(draw({ kind: 'off' }))).toBe('');
		expect(text(draw({ kind: 'unknown' }))).toBe('');
	});

	it('shows a finished play’s grid, hits, points and streak, with "See my result"', () => {
		const html = draw({ kind: 'today', status: statusAfter(RESULT) });
		expect(text(html)).toBe('Daily Trivia #14 4/5 · 3,870 pts · 🔥 Streak: 4 days See my result');
		expect(squares(html).map(({ mark }) => mark)).toEqual([
			'check',
			'check',
			'cross',
			'check',
			'check',
		]);
		expect(html).not.toContain(en('daily.cardStart'));
	});

	it('shows a play left halfway with the rest still to play, how far it got and "Continue"', () => {
		const html = draw({ kind: 'today', status: HALFWAY });
		expect(text(html)).toBe('Daily Trivia #14 Not finished · 1 of 5 · 🔥 Streak: 4 days Continue');
		expect(squares(html)).toEqual([
			{ label: 'Question 1: right', mark: 'check' },
			{ label: 'Question 2: wrong', mark: 'cross' },
			{ label: 'Question 3: still to play', mark: '' },
			{ label: 'Question 4: still to play', mark: '' },
			{ label: 'Question 5: still to play', mark: '' },
		]);
	});

	it('says both in Spanish', () => {
		expect(text(draw({ kind: 'today', status: statusAfter(RESULT) }, 'es'))).toBe(
			[
				es('daily.number', { day: 14 }),
				es('daily.score', { hits: 4, total: 5, score: 3870 }),
				'·',
				es('daily.streak', { count: 4 }),
				es('daily.seeResult'),
			].join(' '),
		);
		const halfway = draw({ kind: 'today', status: HALFWAY }, 'es');
		expect(text(halfway)).toBe(
			[
				es('daily.number', { day: 14 }),
				es('daily.unfinished', { hits: 1, total: 5 }),
				'·',
				es('daily.streak', { count: 4 }),
				es('daily.resume'),
			].join(' '),
		);
		expect(squares(halfway)[4]?.label).toBe(es('daily.toPlay', { index: 5 }));
	});
});
