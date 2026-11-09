// How long the night has gone on, as the title card says it: from its start, which the view says, to
// now on the server's clock, in whole minutes, as the production client counts them, and how many
// games it played in that time, from the view's count. A length since a time of the server's, as a
// countdown is, which decides nothing.
import type { GameTranslate } from '@partydita/game-kit';
import type { en } from './texts/en';

const MINUTE_MS = 60_000;
const HOUR_MINUTES = 60;

/** A length in whole hours and the minutes past them. */
export interface NightLength {
	readonly hours: number;
	readonly minutes: number;
}

/**
 * The night's length from `since` to `now`, on the server's clock, its minutes floored: none while
 * the clock isn't known yet, or where it's behind the start.
 */
export function nightLength(since: number, now: number | null): NightLength {
	const minutes = now === null ? 0 : Math.max(0, Math.floor((now - since) / MINUTE_MS));
	return { hours: Math.floor(minutes / HOUR_MINUTES), minutes: minutes % HOUR_MINUTES };
}

/** "12 games in 1 h 12 min": `played` games in `length`, in minutes alone under an hour. */
export function nightSummary(
	t: GameTranslate<typeof en>,
	played: number,
	{ hours, minutes }: NightLength,
): string {
	const time =
		hours === 0
			? t('durationMinutes', { m: minutes })
			: t('durationHours', { h: hours, m: minutes });
	return played === 1 ? t('introSummaryOne', { time }) : t('introSummary', { games: played, time });
}
