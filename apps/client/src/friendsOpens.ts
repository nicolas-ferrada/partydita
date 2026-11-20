// Friends, which holds the ways into a room or, in one, the room's own panel, opens by itself where
// that holds something the player has to see, now that it no longer sits over the plaza: why a way
// into a room failed, as Play's own; why the last stay ended, as the host taking the player out; a
// stay that stopped, with the press that opens it again; and the door of a room where someone
// streams, which asks first. Each as it comes.
import { followStay } from './followStay';
import type { Menu } from './menu';
import { stayEnd, type Rooms } from './rooms';

/** For as long as the page lives. Returns the function that stops it. */
export function openFriendsWhenNeeded(
	rooms: Pick<Rooms, 'subscribe'>,
	friends: Pick<Menu, 'setOpen'>,
): () => void {
	const stopNone = rooms.subscribe((state) => {
		if (state.kind === 'none' && (state.failure !== undefined || state.ended !== undefined)) {
			friends.setOpen(true);
		}
	});
	// Each stay's door, and its stop, once: not again on every change the room tells meanwhile.
	let phase: string | undefined;
	const stopStay = followStay(rooms, (state) => {
		if (state?.phase === phase) return;
		phase = state?.phase;
		const stopped = state?.phase === 'out' && stayEnd(state.exit)?.kind === 'stopped';
		if (state?.phase === 'door' || stopped) friends.setOpen(true);
	});
	return () => {
		stopNone();
		stopStay();
	};
}
