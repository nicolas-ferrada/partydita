import type { SeatRef } from '@partydita/plaza';
import { seatPlaces, standPlace } from '@partydita/plaza/seats';
import { describe, expect, it } from 'vitest';
import { flatSit, flatSitIn, flatStand, flatStandBy } from './flatSeat';

const trivia = (seat: number): SeatRef => ({ table: 'trivia', seat });
const placeOf = ({ table, seat }: SeatRef) => seatPlaces(table)[seat];

describe('flatSit', () => {
	it('sits the player in the best framed seat nobody holds, at the seat’s place', () => {
		expect(flatSit('trivia', [])).toEqual({
			kind: 'sitting',
			at: placeOf(trivia(0)),
			seat: trivia(0),
		});
		expect(flatSit('trivia', [trivia(0)])).toEqual({
			kind: 'sitting',
			at: placeOf(trivia(1)),
			seat: trivia(1),
		});
		expect(flatSit('trivia', [trivia(1), { table: 'impostor', seat: 0 }, trivia(0)])?.seat).toEqual(
			trivia(2),
		);
	});

	it('keeps the seat the player had there while nobody holds it', () => {
		expect(flatSit('trivia', [trivia(0)], trivia(2))?.seat).toEqual(trivia(2));
		expect(flatSit('trivia', [trivia(2)], trivia(2))?.seat).toEqual(trivia(0));
	});

	it('keeps no seat at another table, nor one the table doesn’t have', () => {
		expect(flatSit('trivia', [], { table: 'impostor', seat: 2 })?.seat).toEqual(trivia(0));
		expect(flatSit('trivia', [], trivia(seatPlaces('trivia').length))?.seat).toEqual(trivia(0));
	});

	it('sits nobody at a table whose every seat is held', () => {
		const every = seatPlaces('trivia').map((_, seat) => trivia(seat));
		expect(flatSit('trivia', every)).toBeUndefined();
		expect(flatSit('trivia', every, trivia(1))).toBeUndefined();
	});

	it('takes a seat one who gives it up holds only once none is free: the worst framed', () => {
		// Every seat held by a person but the last two, which those who give theirs up hold.
		const last = seatPlaces('trivia').length - 1;
		const people = seatPlaces('trivia')
			.slice(0, -2)
			.map((_, seat) => trivia(seat));
		const givenUp = [trivia(last - 1), trivia(last)];
		expect(flatSit('trivia', people, undefined, givenUp)).toEqual({
			kind: 'sitting',
			at: placeOf(trivia(last)),
			seat: trivia(last),
		});
		expect(flatSit('trivia', people, undefined, [trivia(last - 1)])?.seat).toEqual(trivia(last));
		// Held by a person too, it's not given up.
		expect(flatSit('trivia', [...people, trivia(last)], undefined, givenUp)?.seat).toEqual(
			trivia(last - 1),
		);
		// The player's own seat, held by one who gives it up, stays theirs.
		expect(flatSit('trivia', people, trivia(last - 1), givenUp)?.seat).toEqual(trivia(last - 1));
	});
});

describe('flatStand', () => {
	it('stands the player up at the seat’s place', () => {
		expect(flatStand(trivia(1))).toEqual({ kind: 'standing', at: placeOf(trivia(1)) });
	});

	it('stands nobody up from a seat the plaza doesn’t have', () => {
		expect(flatStand(trivia(seatPlaces('trivia').length))).toBeUndefined();
	});
});

describe('flatSitIn', () => {
	it('sits the player in the seat given, at its place', () => {
		expect(flatSitIn(trivia(2))).toEqual({
			kind: 'sitting',
			at: placeOf(trivia(2)),
			seat: trivia(2),
		});
	});

	it('sits nobody past the table’s seats', () => {
		expect(flatSitIn(trivia(seatPlaces('trivia').length))).toBeUndefined();
	});
});

describe('flatStandBy', () => {
	it('stands the player by the table, where every plaza stands one with no seat there', () => {
		expect(flatStandBy('impostor')).toEqual({ kind: 'standing', at: standPlace('impostor') });
	});
});
