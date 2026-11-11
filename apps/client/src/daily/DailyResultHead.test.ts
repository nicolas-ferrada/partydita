// The head of a finished Daily Trivia's result drawn to HTML: the grid, each question's square
// right or wrong by its mark as well as its color; the hits and points in the language's number
// format; the streak; and what the play gave, as the server sent it, right after the play only, in
// English and Spanish.
import { translator, type Locale } from '@partydita/core';
import type { DailyResult } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { finishedOfResult, finishedOfStatus } from './dailyFinished';
import DailyResultHead from './DailyResultHead.svelte';
import { statusAfter } from './dailyStatus';
import { RESULT, squares } from './fixtures';

const i18nIn = (locale: Locale) => ({ t: translator(locale) });
const es = translator('es');

function draw(result: DailyResult, locale: Locale = 'en'): string {
	return render(DailyResultHead, {
		props: { i18n: i18nIn(locale), finished: finishedOfResult(result) },
	}).body.replace(/<!--.*?-->/g, '');
}

describe('DailyResultHead', () => {
	it('draws the grid from the server’s right answers, each with its mark', () => {
		// 0b11011: the third and only the third wrong.
		expect(squares(draw(RESULT))).toEqual([
			{ label: 'Question 1: right', mark: 'check' },
			{ label: 'Question 2: right', mark: 'check' },
			{ label: 'Question 3: wrong', mark: 'cross' },
			{ label: 'Question 4: right', mark: 'check' },
			{ label: 'Question 5: right', mark: 'check' },
		]);
	});

	it('says the hits and points, the streak and the XP the play gave', () => {
		const html = draw(RESULT);
		expect(html).toContain('4/5 · 3,870 pts');
		expect(html).toContain('🔥 Streak: 4 days');
		expect(html).toContain('+14 XP');
		expect(html).toContain('40/75 XP');
		expect(html).not.toContain('You reached level');
		expect(html).not.toContain('Founder');
	});

	it('says a level up, a new rank, becoming a founder and each achievement, as the server sent them', () => {
		const html = draw({
			...RESULT,
			progress: {
				...RESULT.progress,
				levelFrom: 4,
				level: 5,
				into: 6,
				needed: 90,
				unlocked: ['full_week', 'steady'],
				founder: true,
			},
		});
		expect(html).toContain('You reached level 5!');
		expect(html).toContain('New rank: Silver! Your photo gets a new frame.');
		expect(html).toContain('You’re a Founder now!');
		expect(html).toContain('Achievement: Full Week');
		expect(html).toContain('Achievement: Steady');
	});

	it('says no streak where there’s none', () => {
		expect(draw({ ...RESULT, streak: 0 })).not.toContain('🔥');
	});

	it('draws the same head from today’s status as the screen opens on it again, but what it gave', () => {
		const html = render(DailyResultHead, {
			props: { i18n: i18nIn('en'), finished: finishedOfStatus(statusAfter(RESULT)) },
		}).body;
		expect(squares(html).map(({ mark }) => mark)).toEqual([
			'check',
			'check',
			'cross',
			'check',
			'check',
		]);
		expect(html).toContain('4/5 · 3,870 pts');
		expect(html).toContain('🔥 Streak: 4 days');
		expect(html).not.toContain('XP');
	});

	it('says it in Spanish, its points in the language’s number format', () => {
		const html = draw(RESULT, 'es');
		expect(html).toContain(es('daily.score', { hits: 4, total: 5, score: 3870 }));
		expect(html).toContain('3870 pts');
		expect(html).toContain(es('daily.streak', { count: 4 }));
		expect(html).toContain(es('afterGame.xp', { xp: 14 }));
		expect(squares(html)[2]?.label).toBe(es('daily.wrong', { index: 3 }));
	});
});
