// The text a finished Daily Trivia's result is shared with, in English, from the Spanish texts and
// in Portuguese: the day, the grid as green and red squares, the hits and points in the language's
// number format, the streak where there's one, and the day's page at the site's public origin in
// the Daily Trivia's language, which is Spanish for Portuguese in a build that doesn't offer it; and
// never an answer.
import { offeredLocales, translator, type Locale } from '@partydita/core';
import { dailyPagePath } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { finishedOfResult, finishedOfStatus } from './dailyFinished';
import { dailyShareText } from './dailyShareText';
import { statusAfter } from './dailyStatus';
import { RESULT } from './fixtures';

// The languages each build's setting offers: the test build's names Portuguese, production's none.
const TEST_BUILD = offeredLocales('pt');
const PRODUCTION = offeredLocales('');
const i18nIn = (locale: Locale, offered = TEST_BUILD) => ({
	t: translator(locale),
	locale,
	offered,
});
const es = translator('es');
const SITE = 'https://partydita.com';

describe('dailyShareText', () => {
	it('holds the day, the grid, the hits and points, the streak and the day’s page, in English', () => {
		// Questions 1, 2, 4 and 5 right.
		expect(dailyShareText(i18nIn('en'), finishedOfResult(RESULT), SITE)).toBe(
			[
				'Partydita · Daily Trivia #14',
				'🟩🟩🟥🟩🟩 4/5 · 3,870 pts',
				'🔥 Streak: 4 days',
				'https://partydita.com/today/14',
			].join('\n'),
		);
	});

	it('says it from the Spanish texts, its page at the Spanish path', () => {
		expect(dailyShareText(i18nIn('es'), finishedOfResult(RESULT), SITE)).toBe(
			[
				`${es('app.name')} · ${es('daily.number', { day: 14 })}`,
				`🟩🟩🟥🟩🟩 ${es('daily.score', { hits: 4, total: 5, score: 3870 })}`,
				es('daily.streak', { count: 4 }),
				`${SITE}${dailyPagePath('es', 14)}`,
			].join('\n'),
		);
		// Spanish writes no separator under 10,000.
		expect(dailyShareText(i18nIn('es'), finishedOfResult(RESULT), SITE)).toContain('3870');
	});

	it('says it in Portuguese as the Quiz do Dia, its page at the Portuguese path', () => {
		expect(dailyShareText(i18nIn('pt'), finishedOfResult(RESULT), SITE)).toBe(
			[
				'Partydita · Quiz do Dia #14',
				'🟩🟩🟥🟩🟩 4/5 · 3.870 pts',
				'🔥 Sequência: 4 dias',
				'https://partydita.com/hoje/14',
			].join('\n'),
		);
	});

	it('links the Spanish page for Portuguese in a build that doesn’t offer it, as production', () => {
		const finished = finishedOfResult(RESULT);
		expect(dailyShareText(i18nIn('pt', PRODUCTION), finished, SITE).split('\n').at(-1)).toBe(
			'https://partydita.com/hoy/14',
		);
		expect(dailyShareText(i18nIn('es', PRODUCTION), finished, SITE).split('\n').at(-1)).toBe(
			'https://partydita.com/hoy/14',
		);
		expect(dailyShareText(i18nIn('en', PRODUCTION), finished, SITE).split('\n').at(-1)).toBe(
			'https://partydita.com/today/14',
		);
	});

	it('is the same from today’s status as the screen opens on the result again', () => {
		const finished = finishedOfStatus(statusAfter(RESULT));
		expect(dailyShareText(i18nIn('en'), finished, SITE)).toBe(
			dailyShareText(i18nIn('en'), finishedOfResult(RESULT), SITE),
		);
	});

	it('draws every question right or wrong, in the day’s order', () => {
		const all = { ...finishedOfResult(RESULT), mask: 0b11111, hits: 5 };
		const none = { ...finishedOfResult(RESULT), mask: 0, hits: 0, score: 0 };
		const firstOnly = { ...finishedOfResult(RESULT), mask: 0b00001, hits: 1 };
		expect(dailyShareText(i18nIn('en'), all, SITE).split('\n')[1]).toMatch(/^🟩🟩🟩🟩🟩 5\/5 /);
		expect(dailyShareText(i18nIn('en'), none, SITE).split('\n')[1]).toBe('🟥🟥🟥🟥🟥 0/5 · 0 pts');
		expect(dailyShareText(i18nIn('en'), firstOnly, SITE).split('\n')[1]).toMatch(
			/^🟩🟥🟥🟥🟥 1\/5 /,
		);
	});

	it('says one day’s streak alone, and leaves the line out without one', () => {
		const one = { ...finishedOfResult(RESULT), streak: 1 };
		const none = { ...finishedOfResult(RESULT), streak: 0 };
		expect(dailyShareText(i18nIn('en'), one, SITE).split('\n')[2]).toBe('🔥 Streak: 1 day');
		expect(dailyShareText(i18nIn('es'), one, SITE).split('\n')[2]).toBe(es('daily.streakOne'));
		expect(dailyShareText(i18nIn('en'), none, SITE).split('\n')).toEqual([
			'Partydita · Daily Trivia #14',
			'🟩🟩🟥🟩🟩 4/5 · 3,870 pts',
			'https://partydita.com/today/14',
		]);
	});

	it('links the day’s page at the origin it’s given, whatever its form', () => {
		const finished = finishedOfResult(RESULT);
		expect(
			dailyShareText(i18nIn('en'), finished, 'https://dev.partydita.com').split('\n').at(-1),
		).toBe('https://dev.partydita.com/today/14');
		expect(dailyShareText(i18nIn('es'), finished, 'http://localhost:5173').split('\n').at(-1)).toBe(
			`http://localhost:5173${dailyPagePath('es', 14)}`,
		);
	});

	it('never says an answer, nor a question or its category', () => {
		const shared = dailyShareText(i18nIn('en'), finishedOfResult(RESULT), SITE);
		for (const { text, catName, options } of RESULT.results) {
			expect(shared).not.toContain(text);
			expect(shared).not.toContain(catName);
			for (const option of options) expect(shared).not.toMatch(new RegExp(`\\b${option}\\b`));
		}
	});
});
