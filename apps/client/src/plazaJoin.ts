// What the plaza's chip over Play offers a member of a public room, whose press is Play's, which sits
// them at its table: while its lobby counts down, its countdown, "Zapping in 12 s · Join"; and while
// a game runs there, its next round, "Join the next round", unless the room has them at its table
// already. Nothing in a private room, where everyone plays, nor in the room's audience, which never
// sits.
import type { RoomSnapshot } from '@partydita/core';
import type { PublicCountdown } from './publicCountdown';
import { atTable } from './publicTable';
import { isMember } from './roomMembers';

/** What the chip offers. */
export type PlazaJoin =
	| { readonly kind: 'countdown'; readonly countdown: PublicCountdown }
	| { readonly kind: 'nextRound' };

/** What the chip offers in `room`, the stay's, whose `countdown` the room's follower tells. */
export function plazaJoin(
	room: RoomSnapshot | undefined,
	countdown: PublicCountdown | null,
): PlazaJoin | undefined {
	if (room === undefined || room.view.public !== true || !isMember(room)) return undefined;
	if (room.view.game !== null) return atTable(room) ? undefined : { kind: 'nextRound' };
	return countdown === null ? undefined : { kind: 'countdown', countdown };
}
