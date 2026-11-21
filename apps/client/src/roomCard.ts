// The one card the room's panel shows a member, of the community's and the Daily Trivia's, so that
// on a phone the panel leaves the plaza in view: the Daily Trivia's while today's play isn't
// finished, since the player can play it alone while the room waits for players, or in a public
// room's lobby; the community's otherwise; and a finished play's where none of the community's
// shows.
import type { RoomSnapshot } from '@partydita/core';
import { cardToShow, dueCards, type CardsState, type CommunityCard } from './communityCards';
import { showsDailyIn } from './daily/dailyInRoom';
import { isFinished, type DailyCard } from './daily/dailyStatus';
import type { GameRegistry } from './gameHost/registry';

export type RoomCard = CommunityCard | 'daily';

/**
 * The card the panel shows in `room`, whose id is `roomId`, if any: the community's as `cards`
 * says, and the Daily Trivia's as today's status `daily` says.
 */
export function roomCard(
	room: RoomSnapshot,
	roomId: string,
	games: GameRegistry,
	cards: CardsState,
	daily: DailyCard,
): RoomCard | undefined {
	const dailyDue = daily.kind === 'today' && showsDailyIn(room);
	if (dailyDue && !isFinished(daily.status)) return 'daily';
	return cardToShow(dueCards(room, games), roomId, cards) ?? (dailyDue ? 'daily' : undefined);
}
