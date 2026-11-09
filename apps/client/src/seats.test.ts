import type { SeatRef, TableId } from '@partydita/plaza';
import { describe, expect, it } from 'vitest';
import { sameSeat, seatOf, yieldsSeat } from './seats';

const SEAT: SeatRef = { table: 'games', seat: 2 };
const ORDER = ['ana', 'beto', 'cata'];

/** Each member in `seats` sits there, and the others sit nowhere. */
const sittingIn =
	(seats: Record<string, SeatRef>) =>
	(id: string): SeatRef | undefined =>
		seats[id];

describe('seatOf', () => {
	it('tells the seat of a walk that sits, and none of one that does not', () => {
		expect(seatOf({ kind: 'sitting', at: { x: 0, z: 0 }, seat: SEAT })).toEqual(SEAT);
		expect(seatOf({ kind: 'standing', at: { x: 0, z: 0 } })).toBeUndefined();
		expect(seatOf(undefined)).toBeUndefined();
	});
});

describe('sameSeat', () => {
	it('matches the table and the seat both', () => {
		expect(sameSeat(SEAT, { table: 'games', seat: 2 })).toBe(true);
		expect(sameSeat(SEAT, { table: 'games', seat: 3 })).toBe(false);
		// At a table of an older app's.
		expect(sameSeat(SEAT, { table: 'impostor' as TableId, seat: 2 })).toBe(false);
	});
});

describe('yieldsSeat', () => {
	it('gives the seat up to a member earlier in the room who sits there too', () => {
		expect(yieldsSeat(ORDER, 'beto', SEAT, sittingIn({ ana: SEAT }))).toBe(true);
		expect(yieldsSeat(ORDER, 'cata', SEAT, sittingIn({ ana: SEAT }))).toBe(true);
	});

	it('keeps the seat from a member later in the room', () => {
		expect(yieldsSeat(ORDER, 'ana', SEAT, sittingIn({ beto: SEAT, cata: SEAT }))).toBe(false);
	});

	it('keeps a seat nobody earlier sits in', () => {
		const elsewhere = { table: 'games', seat: 1 } as const;
		expect(yieldsSeat(ORDER, 'cata', SEAT, sittingIn({ ana: elsewhere }))).toBe(false);
		expect(yieldsSeat(ORDER, 'cata', SEAT, sittingIn({}))).toBe(false);
	});

	it('gives up nothing outside the room’s members', () => {
		expect(yieldsSeat(ORDER, 'dani', SEAT, sittingIn({ ana: SEAT }))).toBe(false);
	});
});
