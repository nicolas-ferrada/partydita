// Where each table's seats are, and where one stands by a table with no seat there, for the client
// with no 3D plaza to seat its player: the 2D plaza tells the room where its player sits from the
// same layout the 3D plaza seats them by, so the two never disagree. The client's entry loads it
// without the plaza, so nothing it imports may reach Three.js, nor anything heavy.
import { createPlazaGrid } from './nav/walkable';
import { tableOf, type TableId } from './tables';
import type { Place } from './walk';

/** The places of `table`'s seats, by their place among its seats: the best framed first. */
export function seatPlaces(table: TableId): readonly Place[] {
	return tableOf(table).seats.map(({ x, z }) => ({ x, z }));
}

// Each table's, worked out once: the grid is built only for it.
const standing = new Map<TableId, Place>();

/**
 * Where one stands by `table` with no seat there, past its seats or at a full table: the walkable
 * place nearest its middle. Every plaza, 3D or 2D, puts them there, so every screen agrees.
 */
export function standPlace(table: TableId): Place {
	let place = standing.get(table);
	if (!place) {
		const { at } = tableOf(table);
		const { x, z } = createPlazaGrid().nearestFree(at.x, at.z);
		place = { x, z };
		standing.set(table, place);
	}
	return place;
}
