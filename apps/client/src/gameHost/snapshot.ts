// The room as a game draws it: the running game's phase, deadline and views, the step an action
// on its phase carries, who plays it, who the player is and who hosts, and the room's audience as
// everyone sees it, from the room's snapshot, whether the game started while the player was in the
// room, which the host heard, and that it plays on its own: the room's game is never a round of
// another's match.
import type { RoomSnapshot } from '@partydita/core';
import type { GameSnapshot } from '@partydita/game-kit';
import { membersOf } from '../roomMembers';

/**
 * The game running in `room`, as the game draws it, or none in the lobby. `live` says whether the
 * room is live, rather than as it last was while it opens again, and `started` whether the room said
 * the game started while the player was in it.
 */
export function gameSnapshot(
	room: RoomSnapshot,
	live: boolean,
	started = false,
): GameSnapshot | undefined {
	const { game } = room.view;
	if (!game) return undefined;
	const members = membersOf(room);
	const { count, top, last } = room.view.audience;
	return {
		phase: game.phase,
		deadline: game.deadline,
		step: room.view.step,
		view: game.view,
		// The player's own, which only their screen ever has.
		private: room.private,
		seats: members
			.filter(({ watching }) => !watching)
			.map(({ id, name, avatar, bot, away }) => ({ id, name, avatar, bot, away })),
		you: room.you,
		host: room.view.hostId,
		watching: members.some(({ you, watching }) => you && watching),
		live,
		started,
		asRound: false,
		// Only what a game shows of it: never who's in it, who asked to play or who's invited.
		crowd: { count, top, last },
	};
}
