// What the Daily Trivia says of a day on its card and its screen alike, in the production client's
// words, with the server's numbers as they came, in the language's number format: its title, the
// streak, the hits and points, and a play left halfway.
import { DAILY_QUESTIONS, type DailyPlayed } from '@partydita/protocol';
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

/** "Not finished · 2 of 5": a play left halfway, and its right answers so far. */
export function unfinishedLine(i18n: Say, hits: number): string {
	return i18n.t('daily.unfinished', { hits, total: DAILY_QUESTIONS });
}

/**
 * What the card says of today's play once started, with the streak it makes: "4/5 · 3,870 pts ·
 * 🔥 Streak: 6 days" once it's finished, or "Not finished · 2 of 5 · 🔥 Streak: 4 days".
 */
export function playedLine(i18n: Say, played: DailyPlayed): string {
	const head =
		played.step >= DAILY_QUESTIONS
			? scoreLine(i18n, played.hits, played.score)
			: unfinishedLine(i18n, played.hits);
	const streak = streakLine(i18n, played.streak);
	return streak === null ? head : `${head} · ${streak}`;
}
