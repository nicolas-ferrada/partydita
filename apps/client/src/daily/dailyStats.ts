// The player's Daily Trivia stats as the result's card draws them, from the server's counts as they
// came: the plays with every question right as a share of every play, and a bar for each number of
// right answers, from every question down to none, as long as its plays against the most any had.
import type { DailyStats } from '@partydita/protocol';

/** One number of right answers, and how many plays had it. */
export interface DailyBar {
	readonly hits: number;
	readonly plays: number;
	/** Its length against the longest bar's, from 0 to 1. */
	readonly length: number;
	/** Today's play had this many. */
	readonly today: boolean;
}

/** The plays with every question right, as a whole percent of every play: 0 before any. */
export function perfectPercent({ played, perfect }: DailyStats): number {
	return played > 0 ? Math.round((perfect / played) * 100) : 0;
}

/**
 * A bar for each number of right answers the server counted, the most first, `today` being how many
 * today's play had, or null where it isn't finished.
 */
export function barsOf({ dist }: DailyStats, today: number | null): DailyBar[] {
	// At least one, so that no play at all draws every bar at its shortest.
	const most = Math.max(1, ...dist);
	return dist
		.map((plays, hits) => ({ hits, plays, length: plays / most, today: hits === today }))
		.reverse();
}
