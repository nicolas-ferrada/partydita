// The room as each stay last had it, kept once the stay is over and while it opens again: the
// room's panel shows it under why the stay is over, even a panel that only came back as the player
// stood up from a table, rather than empty.
import type { RoomConnection, RoomSnapshot } from '@partydita/core';
import { followStay } from './followStay';
import type { Rooms } from './rooms';

export interface LastRoom {
	/** The room as the stay that lives in `connection` last had it, if it ever had one. */
	of(connection: RoomConnection): RoomSnapshot | undefined;
}

/** For as long as the page lives. */
export function keepLastRoom(rooms: Pick<Rooms, 'subscribe'>): LastRoom {
	// Weakly, so that a stay that's over takes its room with it.
	const kept = new WeakMap<RoomConnection, RoomSnapshot>();
	followStay(rooms, (state, connection) => {
		if (connection !== undefined && state !== undefined && 'room' in state) {
			kept.set(connection, state.room);
		}
	});
	return { of: (connection) => kept.get(connection) };
}
