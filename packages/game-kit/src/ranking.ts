// A game's ranking, read from its view as the production client's games read it: who's ranked, the
// players at the table in the room's order and the audience's seat as the view has it, never one
// who left, whose points the view keeps; their standings; where each stood before a round; and
// whether the game's end stands the best on a podium. The server counts every point and names the
// winners; this only orders what it sent.
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { standingsOf, type Standing } from './standings';

/** What a game's view holds of its points. */
export interface PointsView {
	/** Who's at the table, in the order they arrived, which breaks a tie. */
	readonly players: readonly string[];
	/** Everyone's totals, as the server counts them: those who left too. */
	readonly scores: Readonly<Record<string, number>>;
	/** Who won, as the server names them, on the podium's phase. */
	readonly winners: readonly string[];
}

/** How a game's view ranks its players, where it ranks them otherwise than most. */
export interface Ranking {
	/**
	 * Where the view has the audience's seat once it plays: in `players`, as one more at the table,
	 * or only in `scores` and the winners, as the Impostor's, where it's ranked after the players
	 * once it scored. In `players` where the game doesn't say.
	 */
	readonly audience?: 'players' | 'scores';
	/**
	 * The order equal totals go in, under a broken tie's winners, as by more right answers: who's
	 * ranked, in the room's order, where the game doesn't say. They still share their place.
	 */
	readonly order?: readonly string[];
}

/** Who's ranked, in the room's order. */
export function rankedOf(
	view: Pick<PointsView, 'players' | 'scores'>,
	{ audience = 'players' }: Ranking = {},
): readonly string[] {
	return audience === 'scores' && Object.prototype.hasOwnProperty.call(view.scores, AUDIENCE_SEAT)
		? [...view.players, AUDIENCE_SEAT]
		: view.players;
}

/**
 * Everyone ranked by their totals, most first, with their places: a tie shares one, and where the
 * game broke a tie at the top, its winners alone take the first.
 */
export function standingsIn(view: PointsView, ranking: Ranking = {}): readonly Standing[] {
	const ids = rankedOf(view, ranking);
	return standingsOf(
		Object.fromEntries(ids.map((id) => [id, view.scores[id] ?? 0])),
		ranking.order ?? ids,
		view.winners,
	);
}

/** A record's own value for `key`: never Object's, for an id such as `constructor`. */
const own = (record: Readonly<Record<string, number>>, key: string): number | undefined =>
	Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;

/**
 * Where each of `ids` stood before the round, which a round's ranking slides from: the server's
 * total, less what the round gave them.
 */
export function totalsBefore(
	ids: readonly string[],
	view: Pick<PointsView, 'scores'>,
	round: { readonly points: Readonly<Record<string, number>> },
): Readonly<Record<string, number>> {
	return Object.fromEntries(
		ids.map((id) => [id, (own(view.scores, id) ?? 0) - (own(round.points, id) ?? 0)]),
	);
}

/**
 * Whether the game's end stands the top three on the podium, rather than a trophy alone: only where
 * the game played to its end, more than one is ranked, and the server names winners, so that no
 * podium of zeros shows where it names none as nobody scored.
 */
export function podiumShows(
	view: Pick<PointsView, 'winners'> & { readonly endReason: string | null },
	standings: readonly Standing[],
): boolean {
	return view.endReason !== 'not_enough_players' && standings.length > 1 && view.winners.length > 0;
}
