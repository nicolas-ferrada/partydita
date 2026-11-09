// The round just played, as the standings read it from the view: each one's place in it, a tie
// sharing one, and the match points it gave them, already doubled where it counted double. One it
// placed nowhere, as one who scored nothing in it or didn't play it, has no place and won nothing.
// The server places and scores every round; this only reads what it sent.
import type { ShuffleRoundResult } from '@partydita/protocol';

/** The round just played: the last of the history, which the standings always have. */
export function lastRoundOf(view: {
	readonly history: readonly [ShuffleRoundResult, ...ShuffleRoundResult[]];
}): ShuffleRoundResult {
	return view.history[view.history.length - 1] ?? view.history[0];
}

/** A record's own value for `id`: never Object's, for an id such as `constructor`. */
const own = <Value>(record: Readonly<Record<string, Value>>, id: string): Value | undefined =>
	Object.prototype.hasOwnProperty.call(record, id) ? record[id] : undefined;

/** Where `id` placed in `round`, from 1, or null where it placed them nowhere. */
export function placeIn(round: Pick<ShuffleRoundResult, 'places'>, id: string): number | null {
	return own(round.places, id) ?? null;
}

/** The match points `round` gave `id`, or none. */
export function wonIn(round: Pick<ShuffleRoundResult, 'points'>, id: string): number {
	return own(round.points, id) ?? 0;
}
