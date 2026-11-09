// Who Hidden Word ranks by their points, as the production client does: everyone at the table, the
// audience's seat included once it's seated, in the order they arrived. The server counts every
// point; this only orders what it sent.
import { standingsOf, type Standing } from '@partydita/game-kit';
import type { HiddenWordView } from '@partydita/protocol';

/**
 * Everyone at the table ranked by their totals, most first, with their places: a tie shares one,
 * and where the game broke a tie at the top, its winners alone take the first.
 */
export function standingsIn(
	view: Pick<HiddenWordView, 'players' | 'scores' | 'winners'>,
): readonly Standing[] {
	return standingsOf(
		Object.fromEntries(view.players.map((id) => [id, view.scores[id] ?? 0])),
		view.players,
		view.winners,
	);
}
