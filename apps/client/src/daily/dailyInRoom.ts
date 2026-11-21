// The Daily Trivia as the player's room goes, as the production client's lobby had it: its card in
// the room's panel while the room waits for players, and in a public room whenever no game runs
// there, to a member, never to its audience; its screen, opened over the room, closing as a game
// starts there, for the player to go to it, where a question left on screen shows on the card as
// "Not finished" with "Continue"; and today's status asked again as a game ends, for the card in
// the lobby the player is back in. Never on a timer.
import type { RoomConnection, RoomSnapshot } from '@partydita/core';
import { followStay } from '../followStay';
import type { Menu } from '../menu';
import { isMember } from '../roomMembers';
import type { Rooms } from '../rooms';
import { waitsForPlayers } from '../waitingForPlayers';
import type { DailyStatusStore } from './dailyStatus';

/**
 * Whether the Daily Trivia's card is due on the room's panel in `room`, in its lobby, where it
 * shows unless the one card the panel shows is the community's. A public room's lobby always has
 * it, with others in it too: a lively one never waits for players, and the card is the Daily
 * Trivia's one way in there.
 */
export function showsDailyIn(room: RoomSnapshot): boolean {
	if (!isMember(room)) return false;
	return room.view.public === true ? room.view.game === null : waitsForPlayers(room);
}

export interface RoomGamesOptions {
	/** The stay the player is in, if any, whose room's games the Daily Trivia follows. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	/** Today's status, which the card shows. */
	readonly status: Pick<DailyStatusStore, 'ask'>;
	/** Whether the Daily Trivia's screen is open. */
	readonly screen: Pick<Menu, 'setOpen'>;
}

/** For as long as the page lives. Returns the function that stops it. */
export function followRoomGames({ rooms, status, screen }: RoomGamesOptions): () => void {
	// The stay followed, and the game running in its room as it last had it: null with none, and
	// undefined before its room first comes.
	let stay: RoomConnection | undefined;
	let running: string | null | undefined;

	return followStay(rooms, (state, connection) => {
		if (connection !== stay) {
			stay = connection;
			running = undefined;
		}
		if (state === undefined || !('room' in state)) return;
		const { room } = state;
		const game = room.view.game?.id ?? null;
		const before = running;
		running = game;
		// The game takes the player to its table whatever covers the plaza, as it does a player who
		// comes into a room where one runs: the screen leaves the way. Its play goes on later.
		if (game !== null && game !== before) screen.setOpen(false);
		// Back in the lobby, where the card may show. The audience never has it in a room.
		else if (game === null && typeof before === 'string' && isMember(room)) void status.ask();
	});
}
