// The local player's visit to a table: sitting down at a free seat while the camera moves to the
// strip's view of the table, and standing up while it moves back to the plaza view. Its parts are
// the crowd's and the director's: this only says when.
import { LOCAL_PLAYER } from './avatars/avatars';
import type { Crowd, Seat } from './avatars/crowd';
import type { Director, View } from './camera/director';
import { stripView } from './camera/strip';
import type { Table, TableId } from './tables';

export interface TableVisit {
	/** The table the player sits at, or is on the way to, if any. */
	readonly table: TableId | null;
	/**
	 * Walks the player to the best framed free seat at `table` and sits there, while the camera
	 * moves to the strip's view of it.
	 */
	sitAt(table: TableId): void;
	/** Stands the player up where they are, while the camera moves back to the plaza view. */
	standUp(): void;
}

/**
 * The visits of the crowd's local player to `tables`, with `director` moving the camera between
 * `plazaView` and each table's strip.
 */
export function createTableVisit(
	crowd: Crowd,
	director: Director,
	tables: readonly Table[],
	plazaView: View,
): TableVisit {
	// One view per table, so that the director knows a view it's already at.
	const strips = new Map(tables.map((table) => [table.id, stripView(table)]));
	const taken = (seat: Seat): boolean =>
		crowd.avatars.some((avatar, id) => id !== LOCAL_PLAYER && avatar.seat === seat);
	let at: TableId | null = null;
	return {
		get table() {
			return at;
		},
		sitAt(id) {
			const table = tables.find((t) => t.id === id);
			const strip = strips.get(id);
			if (at === id || !table || !strip) return;
			// The seats come best framed first.
			const seat = table.seats.find((s) => !taken(s));
			// With every seat taken, the player stands by the table instead.
			if (seat) crowd.sit(LOCAL_PLAYER, seat);
			else crowd.walkTo(LOCAL_PLAYER, table.at.x, table.at.z);
			at = id;
			director.go(strip);
		},
		standUp() {
			if (at === null) return;
			// Still on the way, it stops where it is.
			crowd.stop(LOCAL_PLAYER);
			crowd.stand(LOCAL_PLAYER);
			at = null;
			director.go(plazaView);
		},
	};
}
