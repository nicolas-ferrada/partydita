// Where the stay the player is in stands, as its room's connection says, followed from one stay to
// the next.
import type { RoomConnection, RoomConnectionState } from '@partydita/core';
import type { Rooms } from './rooms';

/**
 * Calls `run` with where the stay stands now and on every change, and the connection it lives in,
 * and with undefined in no room. Returns the function that stops it.
 */
export function followStay(
	rooms: Pick<Rooms, 'subscribe'>,
	run: (state: RoomConnectionState | undefined, connection: RoomConnection | undefined) => void,
): () => void {
	// Null until the first stay, or none, is told.
	let connection: RoomConnection | undefined | null = null;
	let unfollow: (() => void) | undefined;
	const stopRooms = rooms.subscribe((state) => {
		const next = state.kind === 'room' ? state.connection : undefined;
		if (next === connection) return;
		unfollow?.();
		unfollow = undefined;
		connection = next;
		if (next === undefined) {
			run(undefined, undefined);
			return;
		}
		// A stay that ends as its connection tells a change, as when the host takes the player out,
		// would still be told it after: its subscribers are called from a copy.
		unfollow = next.subscribe((now) => {
			if (connection === next) run(now, next);
		});
	});
	return () => {
		stopRooms();
		unfollow?.();
		unfollow = undefined;
		connection = undefined;
	};
}
