// A room the player was last in, left from a page whose link found another: its own stay, which
// nothing on screen follows, tells the room the player leaves as soon as its socket lets them in,
// and closes. At a live room's door, it closes without going through it: the player never said yes
// to its stream, and the room keeps them away there, as before. One that never gets in gives up,
// and one the page calls off, as it goes back into that room itself, closes with nothing told.
import type { RoomConnection, Timers } from '@partydita/core';

/** How long a room left behind may take to let the player in before the page gives up on it. */
export const LEAVE_BEHIND_MS = 20_000;

/**
 * Leaves the room `connection` opens, once it's in, at its door, or out of it. Returns the function
 * that calls it off while it's on its way: the socket closes, and the room hears nothing.
 */
export function leaveBehind(
	connection: Pick<RoomConnection, 'subscribe' | 'leave'>,
	timers: Timers,
): () => void {
	let over = false;
	// Called only once `timer` is there: by it, by the stay, which is followed after it, or by the
	// function returned.
	const end = (): void => {
		if (over) return;
		over = true;
		timers.clearTimeout(timer);
		// In the room, it tells the room first; anywhere else, as while it's on its way, it only
		// closes.
		connection.leave();
		// Later: a subscriber is told the state at once, before `stop` is there.
		queueMicrotask(() => stop());
	};
	const timer = timers.setTimeout(end, LEAVE_BEHIND_MS);
	const stop = connection.subscribe((state) => {
		if (state.phase !== 'connecting' && state.phase !== 'reconnecting') end();
	});
	return end;
}
