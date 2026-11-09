import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI } from './fixtures';
import { rankedOf, standingsIn } from './ranked';

describe('rankedOf', () => {
	const players = [ANA, BETO, CARO, DANI];

	it('ranks the seated players, in the room’s order', () => {
		expect(rankedOf({ players, scores: { [ANA]: 3, [BETO]: 1 } })).toEqual(players);
	});

	it('ranks the audience’s seat once it scored, and never one who left', () => {
		const scores = { [ANA]: 3, 'p-gone': 9, [AUDIENCE_SEAT]: 0 };
		expect(rankedOf({ players, scores })).toEqual([...players, AUDIENCE_SEAT]);
	});
});

describe('standingsIn', () => {
	const players = [ANA, BETO, CARO];
	const placesOf = (view: Parameters<typeof standingsIn>[0]) =>
		standingsIn(view).map(({ id, total, place }) => [id, total, place]);

	it('orders them by the server’s totals, a broken tie’s winners alone first', () => {
		const scores = { [ANA]: 30, [BETO]: 30, [CARO]: 10, 'p-gone': 90 };
		expect(placesOf({ players, scores, winners: [BETO] })).toEqual([
			[BETO, 30, 1],
			[ANA, 30, 2],
			[CARO, 10, 3],
		]);
	});

	it('shares the first place among the winners of a shared victory', () => {
		const scores = { [ANA]: 30, [BETO]: 30, [CARO]: 10 };
		expect(placesOf({ players, scores, winners: [ANA, BETO] })).toEqual([
			[ANA, 30, 1],
			[BETO, 30, 1],
			[CARO, 10, 3],
		]);
	});

	it('ranks the audience’s seat once it scored', () => {
		const scores = { [ANA]: 5, [BETO]: 0, [CARO]: 1, [AUDIENCE_SEAT]: 12 };
		expect(placesOf({ players, scores, winners: [AUDIENCE_SEAT] })).toEqual([
			[AUDIENCE_SEAT, 12, 1],
			[ANA, 5, 2],
			[CARO, 1, 3],
			[BETO, 0, 4],
		]);
	});
});
