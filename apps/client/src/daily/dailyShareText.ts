// The text a finished Daily Trivia's result is shared with, as the production client's, in the
// language on screen: the day, the grid as green and red squares, the hits and points, the streak
// where there's one, and the day's page. The grid shows how it went without giving any answer away.
import { DAILY_QUESTIONS, dailyLocale, dailyPagePath } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import type { DailyFinished } from './dailyFinished';
import { rightAt } from './dailyStatus';
import { dailyTitle, scoreLine, streakLine } from './dailyTexts';

// The same squares in every language, as chats draw them.
const RIGHT = '🟩';
const WRONG = '🟥';

/**
 * "Partydita · Daily Trivia #14", "🟩🟩🟥🟩🟩 4/5 · 3,870 pts", "🔥 Streak: 6 days" and the day's
 * page in the Daily Trivia's language (`dailyLocale`), `/today/14`, `/hoy/14` or `/hoje/14`, at
 * `origin`, each on its own line. The page's address is whole, so that every chat makes it a link
 * and shows its preview.
 */
export function dailyShareText(
	i18n: Pick<I18n, 't' | 'locale' | 'offered'>,
	finished: Pick<DailyFinished, 'day' | 'mask' | 'hits' | 'score' | 'streak'>,
	origin: string,
): string {
	const grid = Array.from({ length: DAILY_QUESTIONS }, (_, index) =>
		rightAt(finished.mask, index) ? RIGHT : WRONG,
	).join('');
	return [
		`${i18n.t('app.name')} · ${dailyTitle(i18n, finished.day)}`,
		`${grid} ${scoreLine(i18n, finished.hits, finished.score)}`,
		streakLine(i18n, finished.streak),
		new URL(dailyPagePath(dailyLocale(i18n.locale, i18n.offered), finished.day), origin).href,
	]
		.filter((line) => line !== null)
		.join('\n');
}
