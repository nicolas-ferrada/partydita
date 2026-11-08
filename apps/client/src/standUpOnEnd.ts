// A stay that ends without the player leaving, as when the host takes them out, brings them back to
// their own plaza from a table too: the panel that says why, and offers the ways into a room, waits
// for them to stand up, and a table out of the room has no game to play.
import type { Rooms } from './rooms';
import type { Views } from './views';

/** For as long as the page lives. Returns the function that stops it. */
export function standUpWhenStayEnds(
	rooms: Pick<Rooms, 'subscribe'>,
	views: Pick<Views, 'back'>,
): () => void {
	return rooms.subscribe((state) => {
		if (state.kind === 'none' && state.ended !== undefined) views.back();
	});
}
