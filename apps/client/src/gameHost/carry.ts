// A game carried from a public room's catalog to the player's private room. The way there is one the
// app already has: where home is the player's own room, the way the room's panel takes to it, and
// inside an Activity, where home is the call's room, Leave, which takes them home. Either way, the
// player sits at the table again, where the next room's lobby shows. Once they're in that room, their
// app picks the game there, as their press on it would, only where they host it.
import type { RoomView } from '@partydita/protocol';
import type { Play } from '../play';
import type { PublicWays } from '../publicWays';
import type { RoomFailure, Rooms } from '../rooms';
import type { Picker } from './choice';

/** The app's ways to the player's private room, from a public room. */
export interface PrivateWay {
	/** The way to the player's own room, where home is it. */
	readonly ways: Pick<PublicWays, 'go'>;
	/** Where home is, and Leave, which takes the player there. */
	readonly rooms: Pick<Rooms, 'home' | 'leave'>;
	/** Play, which sits the player at the table again, where they were stood up from it. */
	readonly play: Pick<Play, 'press'>;
}

/**
 * Takes the player from the public room they're in to their private room, and sits them at its
 * table: their own room, looked for while they stay, as the room's panel does, or the Activity's
 * room, as Leave goes. Settles with why their own room didn't come, where it didn't, and the
 * player stays; never rejects.
 */
export async function goPrivate({
	ways,
	rooms,
	play,
}: PrivateWay): Promise<RoomFailure | undefined> {
	if (rooms.home === 'activity') {
		rooms.leave();
	} else {
		const failure = await ways.go('chip', 'mine');
		if (failure !== undefined) return failure;
	}
	play.press();
	return undefined;
}

/**
 * What becomes of the game the player carries, in the room they're in now: it waits, still in the
 * public room they leave or while the next one opens; or it's picked there; or dropped, where it
 * can't be.
 */
export type Carried = 'wait' | 'pick' | 'drop';

/**
 * What becomes of the game the player carries in the room `view` holds, with `hosting` whether they
 * host it and `live` whether it's open: picked where they host it and no game runs; dropped where
 * someone else hosts it, as the Activity's room may be, or a game runs there.
 */
export function carriedTo(
	view: Pick<RoomView, 'public' | 'game'>,
	{ hosting, live }: Picker,
): Carried {
	if (!live || view.public === true) return 'wait';
	return hosting && view.game === null ? 'pick' : 'drop';
}
