// As a game this app has starts, or runs as the player comes into its room, the player goes to it
// from wherever they look: to its table to sit in their seat there, or from the room's audience, to
// watch it with no seat, and back to their plaza as it ends. The same game started again from its
// podium is a new game, which takes them there again. At that table, they move as their seat
// changes, as when someone ahead of them leaves. Every screen does the same for its own player, so
// that the strip shows everyone in their seat. A public room plays with those at its table alone:
// whoever it didn't seat in its game, its audience too, is never taken anywhere, neither to a game
// nor back from it, and watches it from where they are, or from its table where they went to it.
import type { RoomSnapshot } from '@partydita/core';
import { followStay } from '../followStay';
import type { Rooms } from '../rooms';
import { isMember } from '../roomMembers';
import type { Views } from '../views';
import { playedAgain } from './again';
import type { GameRegistry } from './registry';
import { gameSeat, gameTable } from './seating';

/**
 * Whether the room's game takes the player to it, and its end back to the plaza: in a public room,
 * only one it seated in it as one who plays, since whoever sat at its table does, and the others,
 * its audience too, go to it by themselves; in any other room, every member, who plays it or watches
 * it from a seat, and its audience.
 */
function takenBy(room: RoomSnapshot): boolean {
	if (room.view.public !== true) return true;
	return (
		isMember(room) &&
		room.view.players.some((player) => player.id === room.you && player.role === 'player')
	);
}

/** For as long as the page lives. Returns the function that stops it. */
export function seatAtGames(
	rooms: Pick<Rooms, 'subscribe'>,
	registry: GameRegistry,
	views: Pick<Views, 'state' | 'seatAt' | 'watch' | 'back'>,
): () => void {
	// The game, its phase and the seat the player had in this stay, null in the audience: undefined
	// before its first room, and null while no game this app has runs.
	let last:
		| { readonly game: string; readonly phase: string; readonly seat: number | null }
		| null
		| undefined;

	/** Whether the room's game is another than the one the player last had, or it started again. */
	const another = (game: string, phase: string): boolean =>
		!last || last.game !== game || playedAgain(last.phase, phase);

	const takeSeat = (room: RoomSnapshot): void => {
		const { game } = room.view;
		const seat = gameSeat(room.view, registry, room.you);
		if (game === null || !seat) {
			last = null;
			return;
		}
		const { view } = views.state;
		const there = view.kind === 'table' && view.table === seat.table;
		// Out of the audience into a seat, as into a new game.
		const starts = another(game.id, game.phase) || last?.seat === null;
		const moves = !starts && last?.seat !== seat.seat && there;
		last = { game: game.id, phase: game.phase, seat: seat.seat };
		// Whoever the game doesn't take isn't taken to it; at its table already, they take their place
		// there.
		if (starts && !there && !takenBy(room)) return;
		if (starts || moves) views.seatAt(seat.table, seat.seat);
	};

	const watchGame = (room: RoomSnapshot): void => {
		const { game } = room.view;
		const table = gameTable(room.view, registry);
		const { view } = views.state;
		if (game === null || table === undefined) {
			// The game they watched ended: the audience's card is in their plaza.
			if (view.kind === 'table' && view.audience && takenBy(room)) views.back();
			last = null;
			return;
		}
		// Out of a seat into the audience, as into a new game.
		const starts = another(game.id, game.phase) || last?.seat !== null;
		last = { game: game.id, phase: game.phase, seat: null };
		// Whoever the game doesn't take isn't taken to it; at its table already, they watch it there.
		const there = view.kind === 'table' && view.table === table;
		if (starts && (there || takenBy(room))) views.watch(table);
	};

	return followStay(rooms, (state) => {
		const room = state && 'room' in state ? state.room : undefined;
		if (!room) last = undefined;
		else if (room.audience !== undefined) watchGame(room);
		else takeSeat(room);
	});
}
