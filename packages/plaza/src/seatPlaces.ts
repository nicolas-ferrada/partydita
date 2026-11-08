// Where each table's seats are, for the client with no 3D plaza to seat its player: the 2D plaza
// tells the room where its player sits from the same layout the 3D plaza seats them by, so the two
// never disagree. The client's entry loads it without the plaza, so nothing it imports may reach
// Three.js, nor anything heavy.
import { tableOf, type TableId } from './tables';
import type { Place } from './walk';

/** The places of `table`'s seats, by their place among its seats: the best framed first. */
export function seatPlaces(table: TableId): readonly Place[] {
	return tableOf(table).seats.map(({ x, z }) => ({ x, z }));
}
