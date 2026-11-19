// What the card of a player in the room's audience shows, from the room as the connection keeps it
// and the server's clock: their points, as the room last sent them; what "Move to the players" does;
// whether their hand is up while the host picks; whether the room has no seat to give, or no person
// playing; and the host's invitation to them, while it lasts. Nothing of it is worked out here: who
// gives the seats, and how many there are, are the view's to say, and the invitation's time, as the
// API documents it, only stops a stale one from showing, since taking it is the room's to decide.
import type { RoomSnapshot, ServerClock, Timers } from '@partydita/core';
import { readAt } from '@partydita/game-kit/serverMoment';
import { audienceInviteEndsAt, type AudienceInvite } from '@partydita/protocol';
import { membersOf } from './roomMembers';

/** A snapshot of the card, replaced whole by the next one. */
export interface AudienceCard {
	/** The player's points in this room. */
	readonly points: number;
	/**
	 * What "Move to the players" does: takes a free seat where the audience takes them, raises the
	 * hand where the host picks, or nothing where the audience takes them and the room has none.
	 */
	readonly play: 'take' | 'raise' | 'none';
	/**
	 * The player's hand is up, among the view's raised hands, while the host picks: once the host no
	 * longer does, as after the room's stream, a hand left up asks nothing, and the player takes a
	 * free seat as anyone in the audience.
	 */
	readonly asked: boolean;
	/** The room has no seat to give now. */
	readonly full: boolean;
	/** No person is one of the room's members: bots aside, nobody plays. */
	readonly nobody: boolean;
	/** The host's invitation to the player, while it lasts. */
	readonly invited: boolean;
}

/** The host's invitation to the player in the audience, whether it still lasts or not, or null. */
function invitationTo(room: RoomSnapshot): AudienceInvite | null {
	const { invite } = room.view.audience;
	return room.audience !== undefined && invite?.id === room.you ? invite : null;
}

/**
 * The card, with the server's clock at `now`, or undefined for a player who isn't in the audience.
 * An invitation doesn't show before the clock is known, which can't tell whether it still lasts.
 */
export function audienceCardOf(room: RoomSnapshot, now: number | null): AudienceCard | undefined {
	if (room.audience === undefined) return undefined;
	const { hostPicks, seats, hands } = room.view.audience;
	const invite = invitationTo(room);
	return {
		points: room.audience.points,
		play: hostPicks ? 'raise' : seats > 0 ? 'take' : 'none',
		asked: hostPicks && hands.some((hand) => hand.id === room.you),
		full: seats === 0,
		nobody: membersOf(room).every((member) => member.bot),
		invited: invite !== null && now !== null && now < audienceInviteEndsAt(invite),
	};
}

/**
 * Calls `read` as the host's invitation to the player stops lasting on the server's clock, so that
 * the card reads the clock again then, and again where a new estimate moved it back. Nothing waits
 * without an invitation to them. Returns what stops it, as the card goes or the room changes.
 */
export function readAsInvitationEnds(
	room: RoomSnapshot,
	clock: ServerClock,
	read: () => void,
	timers: Timers,
): () => void {
	const invite = invitationTo(room);
	return invite === null ? () => {} : readAt(clock, audienceInviteEndsAt(invite), read, timers);
}
