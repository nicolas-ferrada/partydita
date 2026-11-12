// Who the 2D plaza's table card seats, and where its drawing puts each one: round the table, evenly,
// in the room's order, turned so that the player, where they sit there, is at its foot, nearest
// them. Only the seats taken are drawn.
import type { TableId } from '@partydita/plaza';
import type { Roster, RosterEntry } from './roster';

/** Those at `table`, in the room's order. */
export function seatedAt(roster: Roster, table: TableId): readonly RosterEntry[] {
	return roster.filter((entry) => entry.table === table);
}

/**
 * Those at `table` as they go round it: in the room's order, from the player, where they sit there,
 * on to the last and round to those before them.
 */
export function roundTable(roster: Roster, table: TableId): readonly RosterEntry[] {
	const seated = seatedAt(roster, table);
	const you = seated.findIndex((entry) => entry.you);
	return you <= 0 ? seated : [...seated.slice(you), ...seated.slice(0, you)];
}

/** A place on the table's square drawing, as shares of its side from its top left corner. */
export interface Spot {
	readonly x: number;
	readonly y: number;
}

/**
 * Where `count` seats go round a table in the middle of a square drawing, `radius` from its middle,
 * as a share of the square's side: the first at its foot, the rest evenly on from there, clockwise.
 */
export function seatSpots(count: number, radius: number): Spot[] {
	return Array.from({ length: count }, (_, i) => {
		const angle = Math.PI / 2 + (2 * Math.PI * i) / count;
		return { x: 0.5 + radius * Math.cos(angle), y: 0.5 + radius * Math.sin(angle) };
	});
}
