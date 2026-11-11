// What the Daily Trivia says of a day, in English and from the Spanish texts: its title, the
// streak, the hits and points in the language's number format, and where a question stands.
import { translator, type Locale } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { dailyTitle, questionLine, scoreLine, streakLine } from './dailyTexts';

const i18nIn = (locale: Locale) => ({ t: translator(locale) });
const EN = i18nIn('en');
const ES = i18nIn('es');
const es = ES.t;

const asked = (index: number, catName: string) => ({
	index,
	total: 5,
	question: { cat: 'geo', catName, text: 'Which river?', options: ['a', 'b', 'c', 'd'] },
});

describe('the Daily Trivia’s words', () => {
	it('titles the day by its number, or plainly before it’s known', () => {
		expect(dailyTitle(EN, 14)).toBe('Daily Trivia #14');
		expect(dailyTitle(EN, undefined)).toBe('Daily Trivia');
		expect(dailyTitle(ES, 14)).toBe(es('daily.number', { day: 14 }));
		expect(dailyTitle(ES, undefined)).toBe(es('daily.title'));
	});

	it('says the streak in days, one day alone, and nothing without one', () => {
		expect(streakLine(EN, 6)).toBe('🔥 Streak: 6 days');
		expect(streakLine(EN, 1)).toBe('🔥 Streak: 1 day');
		expect(streakLine(EN, 0)).toBeNull();
		expect(streakLine(ES, 6)).toBe(es('daily.streak', { count: 6 }));
		expect(streakLine(ES, 1)).toBe(es('daily.streakOne'));
		expect(streakLine(ES, 0)).toBeNull();
	});

	it('says the hits of the day’s five and the points, in the language’s number format', () => {
		expect(scoreLine(EN, 4, 3870)).toBe('4/5 · 3,870 pts');
		expect(scoreLine(EN, 0, 0)).toBe('0/5 · 0 pts');
		expect(scoreLine(ES, 4, 3870)).toBe(es('daily.score', { hits: 4, total: 5, score: 3870 }));
		// Spanish writes no separator under 10,000, and a point over it.
		expect(scoreLine(ES, 4, 3870)).toContain('3870');
		expect(scoreLine(ES, 5, 12_400)).toContain('12.400');
	});

	it('places a question among the day’s, from 1, with its category', () => {
		expect(questionLine(EN, asked(0, 'Geography'))).toBe('Question 1 of 5 · Geography');
		expect(questionLine(EN, asked(4, 'Art'))).toBe('Question 5 of 5 · Art');
		expect(questionLine(EN, asked(1, ''))).toBe('Question 2 of 5');
		expect(questionLine(ES, asked(1, '[es] Art'))).toBe(
			`${es('daily.question', { index: 2, total: 5 })} · [es] Art`,
		);
	});
});
