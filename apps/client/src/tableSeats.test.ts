// Who the 2D plaza's table card seats, in which order round the table, and where its drawing puts
// each seat.
import { describe, expect, it } from 'vitest';
import type { Roster, RosterEntry } from './roster';
import { roundTable, seatSpots, seatedAt } from './tableSeats';

const entry = (id: string, table: RosterEntry['table'], you = false): RosterEntry => ({
	id,
	name: id,
	avatar: null,
	host: false,
	crown: false,
	away: false,
	watching: false,
	you,
	team: false,
	table,
});

const ROSTER: Roster = [
	entry('ana', 'games'),
	entry('beto', null),
	entry('cata', 'games', true),
	entry('dani', 'games'),
	entry('eli', 'games'),
];

const ids = (entries: readonly RosterEntry[]) => entries.map(({ id }) => id);

describe('seatedAt', () => {
	it('takes those at the table, in the room’s order', () => {
		expect(ids(seatedAt(ROSTER, 'games'))).toEqual(['ana', 'cata', 'dani', 'eli']);
	});

	it('takes nobody where nobody sits, and nobody in no room', () => {
		expect(
			seatedAt(
				ROSTER.map((one) => ({ ...one, table: null })),
				'games',
			),
		).toEqual([]);
		expect(seatedAt([], 'games')).toEqual([]);
	});
});

describe('roundTable', () => {
	it('starts with the player, then goes on in the room’s order, round to those before them', () => {
		expect(ids(roundTable(ROSTER, 'games'))).toEqual(['cata', 'dani', 'eli', 'ana']);
	});

	it('keeps the room’s order where the player doesn’t sit there', () => {
		const standing = ROSTER.map((one) => (one.you ? { ...one, table: null } : one));
		expect(ids(roundTable(standing, 'games'))).toEqual(['ana', 'dani', 'eli']);
	});
});

describe('seatSpots', () => {
	it('puts the first at the table’s foot, then goes round it clockwise, evenly', () => {
		const spots = seatSpots(4, 0.4);
		const expected = [
			{ x: 0.5, y: 0.9 },
			{ x: 0.1, y: 0.5 },
			{ x: 0.5, y: 0.1 },
			{ x: 0.9, y: 0.5 },
		];
		expect(spots).toHaveLength(4);
		spots.forEach((spot, i) => {
			expect(spot.x).toBeCloseTo(expected[i]?.x ?? Number.NaN);
			expect(spot.y).toBeCloseTo(expected[i]?.y ?? Number.NaN);
		});
	});

	it('keeps every seat as far from the middle, and none where nobody sits', () => {
		for (const spot of seatSpots(12, 0.42)) {
			expect(Math.hypot(spot.x - 0.5, spot.y - 0.5)).toBeCloseTo(0.42);
		}
		expect(seatSpots(0, 0.42)).toEqual([]);
		expect(seatSpots(1, 0.42)[0]?.y).toBeCloseTo(0.92);
	});
});
