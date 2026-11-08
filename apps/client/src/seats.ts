// The seats the room's members sit in, and who keeps one that two of them sit in: the one earlier
// in the room's order, so that every screen agrees on it without asking anyone.
import type { SeatRef, Walk } from '@partydita/plaza';

/** The seat a walk sits in, or is on its way to, if any. */
export function seatOf(walk: Walk | undefined): SeatRef | undefined {
	return walk?.kind === 'sitting' ? walk.seat : undefined;
}

export function sameSeat(a: SeatRef, b: SeatRef): boolean {
	return a.table === b.table && a.seat === b.seat;
}

/**
 * Whether the player, `you`, gives up `seat`: a member before them in the room's `order` sits
 * there too, as `seatOfMember` tells, and keeps it.
 */
export function yieldsSeat(
	order: readonly string[],
	you: string,
	seat: SeatRef,
	seatOfMember: (id: string) => SeatRef | undefined,
): boolean {
	const mine = order.indexOf(you);
	// Not among the room's members, the player holds no seat that the others see.
	if (mine < 0) return false;
	return order.slice(0, mine).some((id) => {
		const theirs = seatOfMember(id);
		return theirs !== undefined && sameSeat(theirs, seat);
	});
}
