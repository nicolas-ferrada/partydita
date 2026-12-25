// When the group in a room is offered the Daily Trivia for the channel its Activity runs in: once
// its night has played a few games, between games, with someone else in the room. The server is
// asked while the game that makes them enough still runs, so that the offer is there as the lobby
// comes back, rather than moving what's under it as it comes in.
import type { RoomSnapshot } from '@partydita/core';
import { followStay } from '../followStay';
import { BOT, isMember } from '../roomMembers';
import type { Rooms } from '../rooms';
import type { DailyChannel } from './dailyChannel';
import type { DailyCard, DailyStatusStore } from './dailyStatus';

/** What the table shows the offer from: the offer itself, and today's Daily Trivia. */
export interface NightChannel {
	readonly channel: DailyChannel;
	readonly daily: Pick<DailyStatusStore, 'subscribe' | 'state'>;
}

/** The night's games, as the room's view counts them, that make a group worth asking. */
const GAMES = 3;

/**
 * Whether `room` is a group that may be asked, its night at `played` games: the player one of its
 * members, with another person in it, in a room of their own. A public room's strangers aren't the
 * people of the server the Activity runs in.
 */
function isGroup({ view }: RoomSnapshot, played: number): boolean {
	const people = view.players.filter(({ platform }) => platform !== BOT);
	return view.public !== true && people.length > 1 && played >= GAMES;
}

/**
 * Whether the offer's moment is on in `room`: in its lobby, and not where today's status `daily`
 * says this is already its server's Daily Trivia channel.
 */
export function offersChannelIn(room: RoomSnapshot, daily: DailyCard): boolean {
	const { game, session } = room.view;
	if (!isMember(room) || game !== null || !isGroup(room, session.played)) return false;
	return !(daily.kind === 'today' && daily.status.here === true);
}

/** For as long as the page lives. Returns the function that stops it. */
export function followNightChannel({
	rooms,
	channel,
}: {
	/** The stay the player is in, if any, whose room's night it follows. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	/** The offer, which asks the server once a page however many times it's told to. */
	readonly channel: Pick<DailyChannel, 'ask'>;
}): () => void {
	return followStay(rooms, (state) => {
		if (state === undefined || !('room' in state) || !isMember(state.room)) return;
		const { game, session } = state.room.view;
		if (isGroup(state.room, session.played + (game === null ? 0 : 1))) channel.ask();
	});
}
