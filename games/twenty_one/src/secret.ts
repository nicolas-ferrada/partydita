// 21's secret card, in streamer mode: the player's own hand, its cards and its total, which their
// hand shows only as the table shows anyone's until every hand turned, and what turns it face down:
// the hands turning, and each new hand. There's none without a hand of the player's own, as for one
// who watches it, or on the podium.
import { mineOf, type ShownCards } from './mine';
import type { Screen } from './screen';

export interface Secret {
	/** What it holds: the hand, from the player's own view of it once it came. */
	readonly mine: ShownCards;
	/** The hand settled: its total is the one it settled with. */
	readonly settled: boolean;
	/** The card turns face down as this changes. */
	readonly turnDownOn: string;
}

/** The secret card of `screen`, whose hand `turned` face up for everyone or not, or null. */
export function secretOf(
	{
		streamerMode,
		game,
		own,
		you,
		watching,
	}: Pick<Screen, 'streamerMode' | 'game' | 'own' | 'you' | 'watching'>,
	turned: boolean,
): Secret | null {
	if (!streamerMode || watching || game === null || game.phase === 'game_over') return null;
	const mine = mineOf(game, own, you);
	if (mine === null) return null;
	return {
		mine,
		settled: game.phase === 'result',
		turnDownOn: `${game.view.hand}:${turned}`,
	};
}
