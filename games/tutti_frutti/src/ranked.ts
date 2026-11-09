// Who Tutti Frutti ranks by their points, as the production client does: the seated players, in the
// room's order, and the audience's seat once it scored. Those who left keep their points in the view
// but leave the ranking. The server counts every point; this only says who's ranked.
import { AUDIENCE_SEAT, type TuttiFruttiView } from '@partydita/protocol';

/** Who's ranked, in the room's order, which breaks a tie. */
export function rankedOf(view: Pick<TuttiFruttiView, 'players' | 'scores'>): readonly string[] {
	return Object.prototype.hasOwnProperty.call(view.scores, AUDIENCE_SEAT)
		? [...view.players, AUDIENCE_SEAT]
		: view.players;
}
