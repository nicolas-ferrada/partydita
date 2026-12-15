// What the plaza's chip over Play offers in a public room, whose press is Play's. To a member, whom
// it sits at its table: while its lobby counts down, its countdown, "Zapping in 12 s · Join"; and
// while a game runs there, the game, "Join the game", unless the room has them at its table already.
// To the room's audience, which never sits, and which the game doesn't take to it: while a game
// runs, the way to watch it, "Room full · Watch the game", or where the room has a seat to give,
// "Watch the game" alone, as the audience's card says it's full. Nothing in a private room, where
// everyone plays, and whose game takes its audience to it.
import type { RoomSnapshot } from '@partydita/core';
import type { PublicCountdown } from './publicCountdown';
import { atTable } from './publicTable';
import { isMember } from './roomMembers';

/** What the chip offers. */
export type PlazaJoin =
	| { readonly kind: 'countdown'; readonly countdown: PublicCountdown }
	| { readonly kind: 'nextRound' }
	/** The game to watch, from the room's audience: `full` while the room has no seat to give. */
	| { readonly kind: 'watch'; readonly full: boolean };

/** What the chip offers in `room`, the stay's, whose `countdown` the room's follower tells. */
export function plazaJoin(
	room: RoomSnapshot | undefined,
	countdown: PublicCountdown | null,
): PlazaJoin | undefined {
	if (room === undefined || room.view.public !== true) return undefined;
	const { game, audience } = room.view;
	if (!isMember(room)) {
		return game === null ? undefined : { kind: 'watch', full: audience.seats === 0 };
	}
	if (game !== null) return atTable(room) ? undefined : { kind: 'nextRound' };
	return countdown === null ? undefined : { kind: 'countdown', countdown };
}
