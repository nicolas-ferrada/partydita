// Friends, which holds the room's panel, or where home couldn't come, why, with "Try again", opens
// by itself where that holds something the player has to see, now that it no longer sits over the
// plaza: why home couldn't come, as for Play; why the player was taken home, as the host taking them
// out, once home has them; a stay that stopped, with the press that opens it again; and the door of a
// room where someone streams, which asks first. Each once, as it comes.
import type { RoomConnection } from '@partydita/core';
import { followStay } from './followStay';
import type { Menu } from './menu';
import { stayEnd, type Rooms } from './rooms';

/** For as long as the page lives. Returns the function that stops it. */
export function openFriendsWhenNeeded(
	rooms: Pick<Rooms, 'subscribe'>,
	friends: Pick<Menu, 'setOpen'>,
): () => void {
	const stopHome = rooms.subscribe((state) => {
		if (state.kind === 'failed') friends.setOpen(true);
	});
	// Each stay's door, and its stop, once: not again on every change the room tells meanwhile.
	let phase: string | undefined;
	const stopStay = followStay(rooms, (state) => {
		if (state?.phase === phase) return;
		phase = state?.phase;
		const stopped = state?.phase === 'out' && stayEnd(state.exit)?.kind === 'stopped';
		if (state?.phase === 'door' || stopped) friends.setOpen(true);
	});
	// Why the player was taken home, once per stay at home.
	let told: RoomConnection | undefined;
	const stopBack = rooms.subscribe((state) => {
		if (state.kind !== 'room' || state.back === undefined || state.connection === told) return;
		told = state.connection;
		friends.setOpen(true);
	});
	return () => {
		stopHome();
		stopStay();
		stopBack();
	};
}
