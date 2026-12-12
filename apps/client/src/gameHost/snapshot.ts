// The room as a game draws it: the running game's phase, deadline and views, the step an action
// on its phase carries, who plays it and in which character, who the player is, who hosts, whether
// the player leads the room's flow (`mayLead`), and the room's audience as everyone sees it, from
// the room's snapshot, whether the game started while the player was in the room, which the host
// heard, whether the game keeps its secrets in the secret card, as the device has the player's
// streamer mode and their choice for the game, and that it plays on its own: the room's game is
// never a round of another's match. Someone in the room's audience plays as its seat.
import type { RoomSnapshot } from '@partydita/core';
import type { GameSnapshot } from '@partydita/game-kit';
import { characterFor } from '@partydita/plaza/characters';
import { AUDIENCE_SEAT, readCharacterKey } from '@partydita/protocol';
import { membersOf } from '../roomMembers';
import { mayLead } from './mayLead';

/**
 * The game running in `room`, as the game draws it, or none in the lobby. `live` says whether the
 * room is live, rather than as it last was while it opens again, `started` whether the room said
 * the game started while the player was in it, and `streamerMode` whether the game keeps its
 * secrets in the secret card: the player's streamer mode is on, and they keep this game's there.
 */
export function gameSnapshot(
	room: RoomSnapshot,
	live: boolean,
	started = false,
	streamerMode = false,
): GameSnapshot | undefined {
	const { game } = room.view;
	if (!game) return undefined;
	const members = membersOf(room);
	const keys = new Map(room.view.players.map(({ id, character }) => [id, character]));
	const { count, top, last } = room.view.audience;
	// The room sends someone in its audience the seat's private view, where the game has one.
	const inAudience = room.audience !== undefined;
	return {
		phase: game.phase,
		deadline: game.deadline,
		step: room.view.step,
		view: game.view,
		// The player's own, which only their screen ever has.
		private: room.private,
		// Each in what the plaza draws them in: what they chose, or else what their id gives them,
		// read here rather than through the Shop's choices, whose lists would join the first load.
		seats: members
			.filter(({ watching }) => !watching)
			.map(({ id, name, avatar, bot, away }) => ({
				id,
				name,
				avatar,
				character: readCharacterKey(keys.get(id) ?? null) ?? characterFor(id),
				bot,
				away,
			})),
		you: inAudience ? AUDIENCE_SEAT : room.you,
		host: room.view.hostId,
		mayLead: mayLead(room),
		watching: members.some(({ you, watching }) => you && watching),
		live,
		started,
		asRound: false,
		...(inAudience ? { inAudience } : {}),
		// In the audience too, whose seat's private view is as secret to the room's members.
		...(streamerMode ? { streamerMode } : {}),
		// Only what a game shows of it: never who's in it, who asked to play or who's invited.
		crowd: { count, top, last },
	};
}
