// Whether a room waits for players, for what a screen shows while it does, as an invitation to
// find more: the people in the room and connected, plus the room's bots that would sit at the game
// picked, are fewer than that game's fewest players, as the API's games table gives them, or than
// a party's two with no game picked; or the people alone are fewer than the persons the game picked
// needs, where it needs some. Whether a game can start is still the server's answer.
import type { RoomSnapshot } from '@partydita/core';
import { GAME_MIN_PERSONS, GAME_MIN_PLAYERS, readGameId } from '@partydita/protocol';
import { membersOf } from './roomMembers';

// With no game picked, or one this app doesn't know: a pack of games to play with friends needs
// two, whatever the fewest a game of it takes.
const PARTY = 2;

/** Whether the room, in its lobby, waits for players. Never while a game runs. */
export function waitsForPlayers(room: RoomSnapshot): boolean {
	const { view } = room;
	if (view.game !== null) return false;
	const picked = view.selectedGame === null ? null : readGameId(view.selectedGame.id);
	const needed = picked === null ? PARTY : GAME_MIN_PLAYERS[picked];
	// As the room seats them: someone who dropped without leaving isn't here.
	const people = membersOf(room).filter(
		(member) => !member.bot && !member.away && !member.watching,
	).length;
	const persons = picked === null ? 0 : (GAME_MIN_PERSONS[picked] ?? 0);
	return people < persons || people + (view.bots?.seats ?? 0) < needed;
}
