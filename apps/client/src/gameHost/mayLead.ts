// Who may lead the room's flow, as the API's contract lets them: the host, and in a public room,
// which has none, any member seated in it, which everyone in the lobby is, and during a game, those
// who play it, but a bot. Someone in the room's audience isn't one of its members, and never may.
// Leading is picking the room's game, changing its options and starting it, opening the night's
// awards, and moving a game on past what's already over, as its podium's way back to the lobby:
// what keeps a public room, where strangers arrive one by one, from waiting on anyone. Adding the
// bots and taking them out is the host's too, but a public room seats its own, so there nobody's.
// What a host does to the others, as removing someone, ending a game or cutting a turn short, stays
// the host's, and in a public room nobody's. The room decides all the same: this only offers the
// controls where the room would take what they send.
import type { RoomSnapshot } from '@partydita/core';
import type { RoomView } from '@partydita/protocol';
import { BOT } from '../roomMembers';

/** The room as the rule reads it: who the player is, whether it put them in its audience, its view. */
export interface LeadRoom {
	readonly you: string;
	readonly audience?: RoomSnapshot['audience'];
	readonly view: Pick<RoomView, 'hostId' | 'public' | 'players'>;
}

/**
 * Whether the player may lead the room's flow: pick its game, change its options and start it, add
 * and take out its bots where the room isn't public, open the night's awards, and move a game they
 * play on past what's over.
 */
export function mayLead({ you, audience, view }: LeadRoom): boolean {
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
export function waitsForHost(room: LeadRoom): boolean {
	return room.view.public !== true && !mayLead(room);
}
