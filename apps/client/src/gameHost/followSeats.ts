// As a game this app has starts, or runs as the player comes into its room, the player goes to it
// from wherever they look: to its table to sit in their seat there, or from the room's audience, to
// watch it with no seat, and back to their plaza as it ends. At that table, they move as their seat
// changes, as when someone ahead of them leaves. Every screen does the same for its own player, so
// that the strip shows everyone in their seat.
import type { RoomSnapshot } from '@partydita/core';
import { followStay } from '../followStay';
import type { Rooms } from '../rooms';
import type { Views } from '../views';
import type { GameRegistry } from './registry';
import { gameSeat, gameTable } from './seating';

/** For as long as the page lives. Returns the function that stops it. */
export function seatAtGames(
	rooms: Pick<Rooms, 'subscribe'>,
	registry: GameRegistry,
	views: Pick<Views, 'state' | 'seatAt' | 'watch' | 'back'>,
): () => void {
	// The game and the seat the player had in this stay, null in the audience: undefined before its
	// first room, and null while no game this app has runs.
	let last: { readonly game: string; readonly seat: number | null } | null | undefined;

	const takeSeat = (room: RoomSnapshot): void => {
		const game = room.view.game?.id;
		const seat = gameSeat(room.view, registry, room.you);
		if (game === undefined || !seat) {
			last = null;
			return;
		}
		const { view } = views.state;
		// Out of the audience into a seat, as into a new game.
		const starts = !last || last.game !== game || last.seat === null;
		const moves =
			!starts && last?.seat !== seat.seat && view.kind === 'table' && view.table === seat.table;
		last = { game, seat: seat.seat };
		if (starts || moves) views.seatAt(seat.table, seat.seat);
	};

	const watchGame = (room: RoomSnapshot): void => {
		const game = room.view.game?.id;
		const table = gameTable(room.view, registry);
		const { view } = views.state;
		if (game === undefined || table === undefined) {
			// The game they watched ended: the audience's card is in their plaza.
			if (view.kind === 'table' && view.audience) views.back();
			last = null;
			return;
		}
		// Out of a seat into the audience, as into a new game.
		const starts = !last || last.game !== game || last.seat !== null;
		last = { game, seat: null };
		if (starts) views.watch(table);
	};

	return followStay(rooms, (state) => {
		const room = state && 'room' in state ? state.room : undefined;
		// A stream screen's page draws the game its own way.
		if (!room || room.watch !== undefined) last = undefined;
		else if (room.audience !== undefined) watchGame(room);
		else takeSeat(room);
	});
}
