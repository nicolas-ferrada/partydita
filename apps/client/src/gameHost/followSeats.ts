// As a game this app has starts, or runs as the player comes into its room, the player goes to its
// table to sit in their seat there, from wherever they look. At that table, they move as their seat
// changes, as when someone ahead of them leaves. Every screen does the same for its own player, so
// that the strip shows everyone in their seat.
import { followStay } from '../followStay';
import { isMember } from '../roomMembers';
import type { Rooms } from '../rooms';
import type { Views } from '../views';
import type { GameRegistry } from './registry';
import { gameSeat } from './seating';

/** For as long as the page lives. Returns the function that stops it. */
export function seatAtGames(
	rooms: Pick<Rooms, 'subscribe'>,
	registry: GameRegistry,
	views: Pick<Views, 'state' | 'seatAt'>,
): () => void {
	// The game and the seat the player had in this stay: undefined before its first room, and null
	// while no game this app has runs.
	let last: { readonly game: string; readonly seat: number } | null | undefined;
	return followStay(rooms, (state) => {
		const room = state && 'room' in state && isMember(state.room) ? state.room : undefined;
		if (!room) {
			last = undefined;
			return;
		}
		const game = room.view.game?.id;
		const seat = gameSeat(room.view, registry, room.you);
		if (game === undefined || !seat) {
			last = null;
			return;
		}
		const { view } = views.state;
		const starts = !last || last.game !== game;
		const moves =
			!starts && last?.seat !== seat.seat && view.kind === 'table' && view.table === seat.table;
		last = { game, seat: seat.seat };
		if (starts || moves) views.seatAt(seat.table, seat.seat);
	});
}
