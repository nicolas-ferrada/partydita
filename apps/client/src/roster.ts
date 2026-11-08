// Who's in the room and at which table each sits, in the room's order: the members the 3D plaza
// draws, as the 2D plaza lists them, so that nobody is invisible to a player without 3D. Who's away
// and who's the player are the room's panel's, so that the two never tell them apart.
import type { RoomSnapshot } from '@partydita/core';
import type { TableId, Walk } from '@partydita/plaza';
import { membersOf } from './roomMembers';
import { seatOf } from './seats';

export interface RosterEntry {
	readonly id: string;
	readonly name: string;
	/** Not here now: their place stays, and so does their seat. */
	readonly away: boolean;
	/** The player themselves. */
	readonly you: boolean;
	/** The table they sit at, or are on their way to, if any. */
	readonly table: TableId | null;
}

/** A snapshot, replaced whole by the next one. Empty in no room. */
export type Roster = readonly RosterEntry[];

/** The room's members, `room` in no room, each at the table their latest walk, `walkOf`, sits at. */
export function rosterOf(
	room: RoomSnapshot | undefined,
	walkOf: (id: string) => Walk | undefined,
): Roster {
	if (room === undefined) return [];
	return membersOf(room).map(({ id, name, away, you }) => ({
		id,
		name,
		away,
		you,
		table: seatOf(walkOf(id))?.table ?? null,
	}));
}

export function sameRoster(a: Roster, b: Roster): boolean {
	return (
		a.length === b.length &&
		a.every((entry, i) => {
			const other = b[i];
			return (
				other !== undefined &&
				entry.id === other.id &&
				entry.name === other.name &&
				entry.away === other.away &&
				entry.you === other.you &&
				entry.table === other.table
			);
		})
	);
}
