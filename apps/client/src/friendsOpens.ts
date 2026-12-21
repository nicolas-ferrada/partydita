// Friends, which holds the room's panel, or where home couldn't come, why, with "Try again", opens
// by itself where that holds something the player has to see, now that it no longer sits over the
// plaza: why home couldn't come, as for Play; why the player was taken home, as the host taking them
// out, once home has them; and the door of a room where someone streams, which asks first. Each
// once, as it comes. A stay that stopped is the pause's to say, over the whole screen, and the
// player's suspension its own screen's, instead of the room: Friends closes as it comes.
import type { RoomConnection } from '@partydita/core';
import { followStay } from './followStay';
import type { Menu } from './menu';
import type { Rooms } from './rooms';

/** For as long as the page lives. Returns the function that stops it. */
export function openFriendsWhenNeeded(
	rooms: Pick<Rooms, 'subscribe'>,
	friends: Pick<Menu, 'setOpen'>,
): () => void {
	const stopHome = rooms.subscribe((state) => {
		if (state.kind === 'failed') friends.setOpen(true);
		else if (state.kind === 'suspended') friends.setOpen(false);
	});
	// Each stay's door, once: not again on every change the room tells meanwhile.
	let phase: string | undefined;
	const stopStay = followStay(rooms, (state) => {
		if (state?.phase === phase) return;
		phase = state?.phase;
		if (phase === 'door') friends.setOpen(true);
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
