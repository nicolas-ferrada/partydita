// Who's in the room and at which table each sits, in the room's order: the members the 3D plaza
// draws, as the 2D plaza lists them and seats them at its table, so that nobody is invisible to a
// player without 3D. Their avatars, who hosts, who's away, who only watches the game running and
// who's the player are the room's panel's, so that the two never tell them apart, and so is who is
// on Partydita's team. The host's name wears the crown, but in a public room, which will have none.
import type { RoomSnapshot } from '@partydita/core';
import type { TableId, Walk } from '@partydita/plaza';
import { membersOf } from './roomMembers';
import { seatOf } from './seats';

export interface RosterEntry {
	readonly id: string;
	readonly name: string;
	/** Their avatar key, or null for the initial. */
	readonly avatar: string | null;
	readonly host: boolean;
	/**
	 * Their name wears the host's crown, over them and in the 2D plaza's list: the host's, in a room
	 * that isn't public.
	 */
	readonly crown: boolean;
	/** Not here now: their place stays, and so does their seat. */
	readonly away: boolean;
	/** A spectator: they watch the game running until it lets them in. */
	readonly watching: boolean;
	/** The player themselves. */
	readonly you: boolean;
	/** On Partydita's team, as the room's view says. */
	readonly team: boolean;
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
	const crowns = room.view.public !== true;
	return membersOf(room).map(({ id, name, avatar, host, away, watching, you, team }) => ({
		id,
		name,
		avatar,
		host,
		crown: host && crowns,
		away,
		watching,
		you,
		team,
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
				entry.avatar === other.avatar &&
				entry.host === other.host &&
				entry.crown === other.crown &&
				entry.away === other.away &&
				entry.watching === other.watching &&
				entry.you === other.you &&
				entry.team === other.team &&
				entry.table === other.table
			);
		})
	);
}
