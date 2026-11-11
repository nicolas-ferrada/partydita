// What only the Daily Trivia's screen says, in the production client's words, which comes with the
// screen's chunk rather than the entry: where a question stands among the day's, and when the next
// day's comes.
import type { DailyQuestion } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';

type Say = Pick<I18n, 't'>;

const HOUR_MINUTES = 60;

/** "Question 2 of 5 · Geography": the question's place among the day's, from 1, and its category. */
export function questionLine(
	i18n: Say,
	{ index, total, question }: Pick<DailyQuestion, 'index' | 'total' | 'question'>,
): string {
	return [i18n.t('daily.question', { index: index + 1, total }), question.catName]
		.filter((part) => part !== '')
		.join(' · ');
}

/**
 * "#15 comes in 5 h 12 min", or "#15 comes in 12 min" in its last hour: the number after today's
 * `day`, and the time from `now` to the day's end the server gave, both in milliseconds since the
 * epoch, in whole minutes rounded up from whole seconds, as the production client counts it.
 */
export function nextLine(i18n: Say, day: number, endsAt: number, now: number): string {
	const minutes = Math.max(0, Math.ceil(Math.trunc((endsAt - now) / 1000) / 60));
	const time =
		minutes >= HOUR_MINUTES
			? i18n.t('daily.hoursMinutes', {
					hours: Math.floor(minutes / HOUR_MINUTES),
					minutes: minutes % HOUR_MINUTES,
				})
			: i18n.t('daily.minutes', { minutes });
	return i18n.t('daily.nextIn', { day: day + 1, time });
}
