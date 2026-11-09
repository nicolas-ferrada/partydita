import type { SeatRef, TableId } from '@partydita/plaza';
import { seatPlaces, standPlace } from '@partydita/plaza/seats';
import { describe, expect, it } from 'vitest';
import { flatSit, flatSitIn, flatStand, flatStandBy } from './flatSeat';

const games = (seat: number): SeatRef => ({ table: 'games', seat });
/** A table of an older app's, which the plaza no longer has. */
const ELSEWHERE = 'impostor' as TableId;
const placeOf = ({ table, seat }: SeatRef) => seatPlaces(table)[seat];

describe('flatSit', () => {
	it('sits the player in the best framed seat nobody holds, at the seat’s place', () => {
		expect(flatSit('games', [])).toEqual({
			kind: 'sitting',
			at: placeOf(games(0)),
			seat: games(0),
		});
		expect(flatSit('games', [games(0)])).toEqual({
			kind: 'sitting',
			at: placeOf(games(1)),
			seat: games(1),
		});
		expect(flatSit('games', [games(1), { table: ELSEWHERE, seat: 0 }, games(0)])?.seat).toEqual(
			games(2),
		);
	});

	it('keeps the seat the player had there while nobody holds it', () => {
		expect(flatSit('games', [games(0)], games(2))?.seat).toEqual(games(2));
		expect(flatSit('games', [games(2)], games(2))?.seat).toEqual(games(0));
	});

	it('keeps no seat at another table, nor one the table doesn’t have', () => {
		expect(flatSit('games', [], { table: ELSEWHERE, seat: 2 })?.seat).toEqual(games(0));
		expect(flatSit('games', [], games(seatPlaces('games').length))?.seat).toEqual(games(0));
	});

	it('sits nobody at a table whose every seat is held', () => {
		const every = seatPlaces('games').map((_, seat) => games(seat));
		expect(flatSit('games', every)).toBeUndefined();
		expect(flatSit('games', every, games(1))).toBeUndefined();
	});

	it('takes a seat one who gives it up holds only once none is free: the worst framed', () => {
		// Every seat held by a person but the last two, which those who give theirs up hold.
		const last = seatPlaces('games').length - 1;
		const people = seatPlaces('games')
			.slice(0, -2)
			.map((_, seat) => games(seat));
		const givenUp = [games(last - 1), games(last)];
		expect(flatSit('games', people, undefined, givenUp)).toEqual({
			kind: 'sitting',
			at: placeOf(games(last)),
			seat: games(last),
		});
		expect(flatSit('games', people, undefined, [games(last - 1)])?.seat).toEqual(games(last));
		// Held by a person too, it's not given up.
		expect(flatSit('games', [...people, games(last)], undefined, givenUp)?.seat).toEqual(
			games(last - 1),
		);
		// The player's own seat, held by one who gives it up, stays theirs.
		expect(flatSit('games', people, games(last - 1), givenUp)?.seat).toEqual(games(last - 1));
	});
});

describe('flatStand', () => {
	it('stands the player up at the seat’s place', () => {
		expect(flatStand(games(1))).toEqual({ kind: 'standing', at: placeOf(games(1)) });
	});

	it('stands nobody up from a seat the plaza doesn’t have', () => {
		expect(flatStand(games(seatPlaces('games').length))).toBeUndefined();
	});
});

describe('flatSitIn', () => {
	it('sits the player in the seat given, at its place', () => {
		expect(flatSitIn(games(2))).toEqual({
			kind: 'sitting',
			at: placeOf(games(2)),
			seat: games(2),
		});
	});

	it('sits nobody past the table’s seats', () => {
		expect(flatSitIn(games(seatPlaces('games').length))).toBeUndefined();
	});
});

describe('flatStandBy', () => {
	it('stands the player by the table, where every plaza stands one with no seat there', () => {
		expect(flatStandBy('games')).toEqual({ kind: 'standing', at: standPlace('games') });
	});
});
