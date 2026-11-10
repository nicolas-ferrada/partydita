// Rate's secret card, in streamer mode: the player's secret number for the round, which shows
// nowhere else then, while they write, rate and see each but revealed, and what turns it face down:
// each new round, never a phase or a but within one. There's none without a number of the player's
// own, as for one who watches, the audience's seat, or the round's result.
import type { Screen } from './screen';

export interface Secret {
	/** What it holds. */
	readonly number: number;
	/** The card turns face down as this changes. */
	readonly turnDownOn: number;
}

export function secretOf({
	streamerMode,
	number,
	game,
}: Pick<Screen, 'streamerMode' | 'number' | 'game'>): Secret | null {
	if (!streamerMode || number === null || game === null) return null;
	return { number, turnDownOn: game.view.round };
}
