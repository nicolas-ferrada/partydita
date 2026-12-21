// A stay that ends without the player leaving, as when the host takes them out, brings them back to
// the plaza from a table too: the panel that says why waits for them to stand up, and a table out of
// the room has no game to play. One that stopped, as where another tab took over, leaves them where
// they were: the pause over the whole screen says why, the room paused behind it as it was. The
// player's suspension brings them back too: its screen shows instead of the room.
import { followStay } from './followStay';
import { stopOf } from './roomPause';
import type { Rooms } from './rooms';
import type { Views } from './views';

/** For as long as the page lives. Returns the function that stops it. */
export function standUpWhenStayEnds(
	rooms: Pick<Rooms, 'subscribe'>,
	views: Pick<Views, 'back'>,
): () => void {
	// An end that takes the player out of the room ends the stay as its connection tells it, before
	// the stay could hear it is over: they're taken home, saying why, or told why where home is that
	// same room. A way in that fails ends no stay, nor does the player's own Leave.
	let staying = false;
	const stopHome = rooms.subscribe((state) => {
		const ended =
			staying &&
			(state.kind === 'failed' ||
				state.kind === 'suspended' ||
				(state.kind === 'finding' && state.back !== undefined));
		staying = state.kind === 'room';
		if (ended) views.back();
	});
	const stopOver = followStay(rooms, (state) => {
		if (state?.phase === 'out' && stopOf(state) === undefined) views.back();
	});
	return () => {
		stopHome();
		stopOver();
	};
}
