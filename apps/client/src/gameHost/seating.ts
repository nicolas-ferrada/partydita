// Where the room's members sit at the table of the game running in the room, the same on every
// screen: those who play it take the table's seats in the room's order, from the best framed one
// outward, and those who watch it the seats after theirs. Past the table's seats, they stand by it.
// Every screen works it out from the room's view alone, so they all agree without asking anyone.
import type { SeatRef, TableId } from '@partydita/plaza';
import type { RoomView } from '@partydita/protocol';
import { TABLE } from '../tables';
import { gameEntry, type GameRegistry } from './registry';

/** The room's members in the order they take the seats of the running game's table. */
export function tableOrder(view: RoomView): readonly string[] {
	const ids = (role: 'player' | 'spectator') =>
		view.players.filter((player) => player.role === role).map((player) => player.id);
	return [...ids('player'), ...ids('spectator')];
}

/** The table of the game running in `view`, the one table, if this app has the game. */
export function gameTable(view: RoomView, registry: GameRegistry): TableId | undefined {
	return view.game && gameEntry(registry, view.game.id) ? TABLE : undefined;
}

/**
 * Member `id`'s seat at the table of the game running in `view`, if this app has the game. None for
 * one who isn't a member, as in the room's audience.
 */
export function gameSeat(view: RoomView, registry: GameRegistry, id: string): SeatRef | undefined {
	const table = gameTable(view, registry);
	const seat = tableOrder(view).indexOf(id);
	return table === undefined || seat < 0 ? undefined : { table, seat };
}

/**
 * Who sits at the table as its strip shows them, from left to right, by id: `fromLeft` lists the
 * places of the table's seats in that order. A seat no one takes is left out.
 */
export function atTable(view: RoomView, fromLeft: readonly number[]): readonly string[] {
	const order = tableOrder(view);
	return fromLeft.flatMap((place) => {
		const id = order[place];
		return id === undefined ? [] : [id];
	});
}
