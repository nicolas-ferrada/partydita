// When the game's end stands the best on a podium, as the production client's does: only where the
// server names winners among more than one at the table, and the game played to its end, so that no
// podium of zeros shows. Otherwise a trophy stands alone.
import type { HiddenWordView } from '@partydita/protocol';

export function podiumShows(
	view: Pick<HiddenWordView, 'players' | 'winners' | 'endReason'>,
): boolean {
	return (
		view.endReason !== 'not_enough_players' && view.players.length > 1 && view.winners.length > 0
	);
}
