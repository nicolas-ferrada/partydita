// Who Tutti Frutti ranks by their points, as the production client does: the seated players, in the
// room's order, and the audience's seat once it scored. Those who left keep their points in the view
// but leave the ranking. The server counts every point; this only says who's ranked, and orders them.
import { standingsOf, type Standing } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type TuttiFruttiView } from '@partydita/protocol';

/** Who's ranked, in the room's order, which breaks a tie. */
export function rankedOf(view: Pick<TuttiFruttiView, 'players' | 'scores'>): readonly string[] {
	return Object.prototype.hasOwnProperty.call(view.scores, AUDIENCE_SEAT)
		? [...view.players, AUDIENCE_SEAT]
		: view.players;
}

/**
 * Everyone ranked by their totals, most first, with their places: a tie shares one, and where the
 * game broke a tie at the top, its winners alone take the first.
 */
export function standingsIn(
	view: Pick<TuttiFruttiView, 'players' | 'scores' | 'winners'>,
): readonly Standing[] {
	const ids = rankedOf(view);
	return standingsOf(
		Object.fromEntries(ids.map((id) => [id, view.scores[id] ?? 0])),
		ids,
		view.winners,
	);
}
