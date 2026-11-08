// A stay that ends without the player leaving, as when the host takes them out or another tab takes
// over, brings them back to their own plaza from a table too: the panel that says why, and offers
// the way back, waits for them to stand up, and a table out of the room has no game to play.
import { followStay } from './followStay';
import type { Rooms } from './rooms';
import type { Views } from './views';

/** For as long as the page lives. Returns the function that stops it. */
export function standUpWhenStayEnds(
	rooms: Pick<Rooms, 'subscribe'>,
	views: Pick<Views, 'back'>,
): () => void {
	// An end that takes the player out of the room ends the stay as its connection tells it, before
	// the stay could hear it is over: their own plaza says so instead.
	const stopHome = rooms.subscribe((state) => {
		if (state.kind === 'none' && state.ended !== undefined) views.back();
	});
	const stopOver = followStay(rooms, (state) => {
		if (state?.phase === 'out') views.back();
	});
	return () => {
		stopHome();
		stopOver();
	};
}
