// What only the Daily Trivia's screen says, in English and from the Spanish texts: where a question
// stands, and, on a fake clock, when the next day's comes.
import { translator, type Locale } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { nextLine, questionLine } from './dailyScreenTexts';

const i18nIn = (locale: Locale) => ({ t: translator(locale) });
const EN = i18nIn('en');
const ES = i18nIn('es');
const es = ES.t;

const asked = (index: number) => ({ index, total: 5 });

describe('where a question stands', () => {
	it('places a question among the day’s, from 1, its category left to its card', () => {
		expect(questionLine(EN, asked(0))).toBe('Question 1 of 5');
		expect(questionLine(EN, asked(4))).toBe('Question 5 of 5');
		expect(questionLine(ES, asked(1))).toBe(es('daily.question', { index: 2, total: 5 }));
	});
});

describe('when the next day’s comes', () => {
	const NOW = 1_762_822_000_000;
	const MINUTE = 60_000;
	const HOUR = 60 * MINUTE;
	const at = (ms: number) => NOW + ms;

	it('says the next day’s number, and the hours and minutes to the day’s end', () => {
		expect(nextLine(EN, 14, at(5 * HOUR + 12 * MINUTE), NOW)).toBe('#15 comes in 5 h 12 min');
		expect(nextLine(EN, 14, at(HOUR), NOW)).toBe('#15 comes in 1 h 0 min');
		expect(nextLine(EN, 14, at(23 * HOUR + 59 * MINUTE), NOW)).toBe('#15 comes in 23 h 59 min');
	});

	it('says only the minutes in its last hour', () => {
		expect(nextLine(EN, 14, at(59 * MINUTE), NOW)).toBe('#15 comes in 59 min');
		expect(nextLine(EN, 14, at(12 * MINUTE), NOW)).toBe('#15 comes in 12 min');
	});

	it('rounds whole seconds up to the minute, as the production client counts', () => {
		expect(nextLine(EN, 14, at(12 * MINUTE + 1000), NOW)).toBe('#15 comes in 13 min');
		expect(nextLine(EN, 14, at(12 * MINUTE + 999), NOW)).toBe('#15 comes in 12 min');
		expect(nextLine(EN, 14, at(59 * MINUTE + 30_000), NOW)).toBe('#15 comes in 1 h 0 min');
	});

	it('says 0 minutes once the day’s end has passed', () => {
		expect(nextLine(EN, 14, at(-5 * MINUTE), NOW)).toBe('#15 comes in 0 min');
	});

	it('says it in Spanish', () => {
		expect(nextLine(ES, 14, at(5 * HOUR + 12 * MINUTE), NOW)).toBe(
			es('daily.nextIn', { day: 15, time: es('daily.hoursMinutes', { hours: 5, minutes: 12 }) }),
		);
		expect(nextLine(ES, 14, at(12 * MINUTE), NOW)).toBe(
			es('daily.nextIn', { day: 15, time: es('daily.minutes', { minutes: 12 }) }),
		);
	});
});
