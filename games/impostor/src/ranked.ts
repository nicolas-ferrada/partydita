// Who the Impostor ranks by their points, as the production client does: the seated players, in the
// room's order, and the audience's seat once it scored. The server counts every point; this only
// orders what it sent.
import { standingsOf, type Standing } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type ImpostorView } from '@partydita/protocol';

/** Who's ranked, in the room's order, which breaks a tie. */
export function rankedOf(view: Pick<ImpostorView, 'players' | 'scores'>): readonly string[] {
	return Object.prototype.hasOwnProperty.call(view.scores, AUDIENCE_SEAT)
		? [...view.players, AUDIENCE_SEAT]
		: view.players;
}

/**
 * Everyone ranked by their totals, most first, with their places: a tie shares one, and where the
 * game broke a tie at the top, its winners alone take the first.
 */
export function standingsIn(
	view: Pick<ImpostorView, 'players' | 'scores' | 'winners'>,
): readonly Standing[] {
	const ids = rankedOf(view);
	return standingsOf(
		Object.fromEntries(ids.map((id) => [id, view.scores[id] ?? 0])),
		ids,
		view.winners,
	);
}
