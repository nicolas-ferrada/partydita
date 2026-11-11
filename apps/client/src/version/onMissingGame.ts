// A room whose view names a game this app doesn't have, as the game running or the one picked, is
// on a newer server than this version: as soon as it does, the version watch checks for a newer
// build, however recent its last check.
import { followStay } from '../followStay';
import { namesMissingGame, type GameRegistry } from '../gameHost/registry';
import type { Rooms } from '../rooms';
import type { VersionWatch } from './watch';

/** For as long as the page lives. Returns the function that stops it. */
export function checkVersionOnMissingGame(
	rooms: Pick<Rooms, 'subscribe'>,
	registry: GameRegistry,
	version: Pick<VersionWatch, 'checkNow'>,
): () => void {
	let missing = false;
	return followStay(rooms, (state) => {
		const room = state && 'room' in state ? state.room : undefined;
		const now = room !== undefined && namesMissingGame(room.view, registry);
		if (now && !missing) version.checkNow();
		missing = now;
	});
}
