// What the Daily Trivia says of a day, in the production client's words, with the server's numbers
// as they came, in the language's number format: its title, the streak, the hits and points, and
// where a question stands among the day's.
import { DAILY_QUESTIONS, type DailyQuestion } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';

type Say = Pick<I18n, 't'>;

/** "Daily Trivia #14", or "Daily Trivia" before the day is known. */
export function dailyTitle(i18n: Say, day: number | undefined): string {
	return day === undefined ? i18n.t('daily.title') : i18n.t('daily.number', { day });
}

/** "🔥 Streak: 6 days", or null without one. */
export function streakLine(i18n: Say, streak: number): string | null {
	if (!(streak > 0)) return null;
	return streak === 1 ? i18n.t('daily.streakOne') : i18n.t('daily.streak', { count: streak });
}

/** "4/5 · 3,870 pts". */
export function scoreLine(i18n: Say, hits: number, score: number): string {
	return i18n.t('daily.score', { hits, total: DAILY_QUESTIONS, score });
}

/** "Question 2 of 5 · Geography": the question's place among the day's, from 1, and its category. */
export function questionLine(
	i18n: Say,
	{ index, total, question }: Pick<DailyQuestion, 'index' | 'total' | 'question'>,
): string {
	return [i18n.t('daily.question', { index: index + 1, total }), question.catName]
		.filter((part) => part !== '')
		.join(' · ');
}
