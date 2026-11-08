import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO } from './fixtures';
import { rankedOf, standingsIn } from './ranked';

const players = [ANA, BETO, CARO];

describe('rankedOf', () => {
	it('ranks the seated players in the room’s order, and the audience’s seat once it scored', () => {
		expect(rankedOf({ players, scores: { [ANA]: 1 } })).toEqual(players);
		expect(rankedOf({ players, scores: { [AUDIENCE_SEAT]: 0 } })).toEqual([
			...players,
			AUDIENCE_SEAT,
		]);
	});
});

describe('standingsIn', () => {
	it('orders them by the server’s totals, a broken tie’s winners first', () => {
		const standings = standingsIn({
			players,
			scores: { [ANA]: 3, [BETO]: 3, [CARO]: 1, 'p-gone': 9 },
			winners: [BETO],
		});
		expect(standings.map(({ id, place }) => [id, place])).toEqual([
			[BETO, 1],
			[ANA, 2],
			[CARO, 3],
		]);
	});
});
