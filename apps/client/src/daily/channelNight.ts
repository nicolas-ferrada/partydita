// When the group in a room is offered the Daily Trivia for the channel its Activity runs in: once
// its night has played a few games, between games, with someone else in the room. The server is
// asked before that, as the group is at its table, so that the offer is there as the lobby comes
// back, rather than moving what's under it as it comes in. The table's code alone holds this, which
// the entry never carries.
import type { RoomSnapshot } from '@partydita/core';
import { BOT, isMember } from '../roomMembers';
import type { DailyChannel } from './dailyChannel';
import type { DailyCard, DailyStatusStore } from './dailyStatus';

/** What the table shows the offer from: the offer itself, and today's Daily Trivia. */
export interface NightDaily {
	readonly channel: DailyChannel;
	readonly status: Pick<DailyStatusStore, 'subscribe' | 'state'>;
}

/** The night's games, as the room's view counts them, that make a group worth asking. */
const GAMES = 3;

/**
 * Whether `room` holds a group that may be offered it: the player one of its members, with another
 * person in it, in a room of their own. A public room's strangers aren't the people of the server
 * the Activity runs in.
 */
export function isGroupIn(room: RoomSnapshot): boolean {
	const { players, public: open } = room.view;
	return isMember(room) && open !== true && players.filter(isPerson).length > 1;
}

const isPerson = ({ platform }: { readonly platform: string }): boolean => platform !== BOT;

/**
 * Whether the offer's moment is on in `room`: in a group's lobby, its night a few games in, and not
 * where today's status `daily` says this is already its server's Daily Trivia channel.
 */
export function offersChannelIn(room: RoomSnapshot, daily: DailyCard): boolean {
	const { game, session } = room.view;
	if (game !== null || session.played < GAMES || !isGroupIn(room)) return false;
	return !(daily.kind === 'today' && daily.status.here === true);
}
