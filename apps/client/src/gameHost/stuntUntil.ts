// How long a stunt a game asks for as news may play, by the deadline it gives on the server's clock:
// over with the same margin before it as a moment, and not at all with less left than a moment's
// words need, as it would be too quick to read.
import { MARGIN_MS, SHORTEST_MS } from './moment';

/**
 * How many seconds from now a stunt asked as news has to be over by, with `left` milliseconds to the
 * deadline it gave, or null with none: undefined with no deadline, when it plays as long as a
 * reaction; null with too little left, when it doesn't play.
 */
export function stuntUntil(left: number | null): number | null | undefined {
	if (left === null) return undefined;
	const room = left - MARGIN_MS;
	return room >= SHORTEST_MS ? room / 1000 : null;
}
