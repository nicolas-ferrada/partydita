// A room's socket that drops may be the server deploying, which may come with a newer build of the
// app: each time the stay starts opening its room again, the version watch is asked for a check,
// which runs only if one is due.
import { followStay } from '../followStay';
import type { Rooms } from '../rooms';
import type { VersionWatch } from './watch';

/** For as long as the page lives. Returns the function that stops it. */
export function checkVersionOnReconnect(
	rooms: Pick<Rooms, 'subscribe'>,
	version: Pick<VersionWatch, 'check'>,
): () => void {
	let reconnecting = false;
	return followStay(rooms, (state) => {
		const now = state?.phase === 'reconnecting';
		if (now && !reconnecting) version.check();
		reconnecting = now;
	});
}
