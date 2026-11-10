// A recent game as "Your profile" lists it, as the production client words it: when it ended, by
// the device's own calendar, "today 21:05", "yesterday 21:05" or its date in the language's short
// form; and the player's place in it as the server sent it, or none where they scored nothing.
import type { RecentGame } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';

/**
 * When a game that ended at `endedAt` ended, seen at `now`, both in milliseconds since the epoch:
 * "today 21:05" and "yesterday 21:05" by the day they fall on here, the time on a 24-hour clock as
 * the production client writes it in both languages, and an older one by its day and month.
 */
export function endedWhen(i18n: Pick<I18n, 'locale' | 't'>, endedAt: number, now: number): string {
	const ended = new Date(endedAt);
	const today = new Date(now);
	// By the calendar, not 24 hours back, so that a day an hour shorter or longer still reads right.
	const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
	if (sameDay(ended, today)) return i18n.t('profile.today', { time: timeOf(i18n.locale, ended) });
	if (sameDay(ended, yesterday)) {
		return i18n.t('profile.yesterday', { time: timeOf(i18n.locale, ended) });
	}
	return new Intl.DateTimeFormat(i18n.locale, { month: 'short', day: 'numeric' }).format(ended);
}

/** "#1 of 4", or "no points · 4 players" where the player scored nothing. */
export function placeLine(
	i18n: Pick<I18n, 't'>,
	game: Pick<RecentGame, 'place' | 'players'>,
): string {
	if (game.place !== null) {
		return i18n.t('profile.place', { place: game.place, players: game.players });
	}
	return game.players === 1
		? i18n.t('profile.noPlaceOne')
		: i18n.t('profile.noPlace', { players: game.players });
}

function sameDay(a: Date, b: Date): boolean {
	return (
		a.getFullYear() === b.getFullYear() &&
		a.getMonth() === b.getMonth() &&
		a.getDate() === b.getDate()
	);
}

function timeOf(locale: string, at: Date): string {
	return new Intl.DateTimeFormat(locale, {
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23',
	}).format(at);
}
