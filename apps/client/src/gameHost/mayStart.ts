// Who may pick the room's game, change its options and start it, as the API's contract lets them:
// the host, and in a public room, where strangers arrive one by one and a host who stays without
// playing would leave everyone waiting, any member seated in it, which everyone in the lobby is,
// but a bot. Someone in the room's audience isn't one of its members, and never may. The rest of
// what the host does stays the host's. The room decides all the same: this only offers the
// controls where the room would take what they send.
import type { RoomSnapshot } from '@partydita/core';
import type { RoomView } from '@partydita/protocol';
import { BOT } from '../roomMembers';

/** The room as the rule reads it: who the player is, whether it put them in its audience, its view. */
export interface StartRoom {
	readonly you: string;
	readonly audience?: RoomSnapshot['audience'];
	readonly view: Pick<RoomView, 'hostId' | 'public' | 'players'>;
}

/** Whether the player may pick the room's game, change its options and start it. */
export function mayStart({ you, audience, view }: StartRoom): boolean {
	if (view.hostId === you) return true;
	if (view.public !== true || audience !== undefined) return false;
	return view.players.some(
		(player) => player.id === you && player.role === 'player' && player.platform !== BOT,
	);
}

/**
 * Whether the player reads that the host picks the game and starts it, as who picked the game over
 * its lobby, and who they wait for: where the host alone may, and isn't them. In a public room,
 * anyone seated may have picked it, so nobody is named.
 */
export function waitsForHost(room: StartRoom): boolean {
	return room.view.public !== true && !mayStart(room);
}
