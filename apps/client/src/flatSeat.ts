// The player's walk in the 2D plaza, which has no ground to walk on: sitting at a table puts them in
// a seat there at once, and standing up leaves them standing where they sat. Where they are is the
// seat's place, from the 3D plaza's own layout, so that the others' plazas draw them in the seat,
// or hurry them there, rather than walk them from wherever they were last seen.
import type { SeatRef, TableId, Walk } from '@partydita/plaza';
import { seatPlaces, standPlace } from '@partydita/plaza/seats';
import { sameSeat } from './seats';

/**
 * Sitting at `table`, in a seat there that none of `held` is: `had`, the one the player sits in,
 * when it's there and nobody else keeps it, else the first one free of `givenUp` too, which is the
 * best framed, as the 3D plaza picks, else the last of `givenUp`, the worst framed, whose holders
 * give it up to the player. None when every seat is held otherwise.
 */
export function flatSit(
	table: TableId,
	held: readonly SeatRef[],
	had?: SeatRef,
	givenUp: readonly SeatRef[] = [],
): Extract<Walk, { kind: 'sitting' }> | undefined {
	const places = seatPlaces(table);
	const among = (seats: readonly SeatRef[], seat: SeatRef): boolean =>
		seats.some((other) => sameSeat(other, seat));
	const kept = (seat: SeatRef): boolean =>
		seat.table === table && places[seat.seat] !== undefined && !among(held, seat);
	const seats = places.map((_, seat): SeatRef => ({ table, seat }));
	const seat =
		had && kept(had)
			? had
			: (seats.find((s) => kept(s) && !among(givenUp, s)) ?? [...seats].reverse().find(kept));
	const at = seat && places[seat.seat];
	return seat && at ? { kind: 'sitting', at, seat } : undefined;
}

/** Standing up from `seat`, at its place, or none for a seat the plaza doesn't have. */
export function flatStand(seat: SeatRef): Extract<Walk, { kind: 'standing' }> | undefined {
	const at = seatPlaces(seat.table)[seat.seat];
	return at && { kind: 'standing', at };
}

/**
 * Sitting in `seat`, at its place, whoever else sits there, as in the seat a game gives the player.
 * None past the table's seats, or at a table the plaza doesn't have.
 */
export function flatSitIn(seat: SeatRef): Extract<Walk, { kind: 'sitting' }> | undefined {
	const at = seatPlaces(seat.table)[seat.seat];
	return at && { kind: 'sitting', at, seat };
}

/**
 * Standing by `table` with no seat there, as past the seats a game gives: where every plaza, 3D or
 * 2D, stands one with no seat there.
 */
export function flatStandBy(table: TableId): Extract<Walk, { kind: 'standing' }> {
	return { kind: 'standing', at: standPlace(table) };
}
