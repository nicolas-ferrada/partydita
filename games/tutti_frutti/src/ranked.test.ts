import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI } from './fixtures';
import { rankedOf } from './ranked';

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
