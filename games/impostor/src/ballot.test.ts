import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ballotOf, suspectedBy, tallyOf } from './ballot';
import { ANA, BETO, CARO, DANI } from './fixtures';

const players = [ANA, BETO, CARO, DANI];

describe('ballotOf', () => {
	it('lets the player vote for every seated player but themselves', () => {
		expect(ballotOf({ players, runoff: false, candidates: null }, BETO)).toEqual([ANA, CARO, DANI]);
	});

	it('lets them vote only among the tied in a runoff', () => {
		expect(ballotOf({ players, runoff: true, candidates: [ANA, BETO] }, BETO)).toEqual([ANA]);
		expect(ballotOf({ players, runoff: true, candidates: [ANA, DANI] }, BETO)).toEqual([ANA, DANI]);
	});
});

describe('suspectedBy', () => {
	it('lists who points at each player, in the seated order', () => {
		const by = suspectedBy({ players, suspicions: { [DANI]: ANA, [BETO]: ANA, [ANA]: CARO } });
		expect([...by]).toEqual([
			[CARO, [ANA]],
			[ANA, [BETO, DANI]],
		]);
	});

	it('takes no mark from a name that isn’t one of the marks', () => {
		expect(suspectedBy({ players: ['constructor'], suspicions: {} }).size).toBe(0);
	});
});

describe('tallyOf', () => {
	it('lists the votes each got, most first, ties in the seated order, the audience after', () => {
		const reveal = {
			runoff: false,
			votes: {},
			tally: { [DANI]: 2, [AUDIENCE_SEAT]: 2, [ANA]: 2, [CARO]: 3, [BETO]: 0 },
			accusedId: CARO,
			tiedIds: [],
			accusedIsImpostor: false,
		};
		expect(tallyOf(reveal, players)).toEqual([
			{ id: CARO, votes: 3 },
			{ id: ANA, votes: 2 },
			{ id: DANI, votes: 2 },
			{ id: AUDIENCE_SEAT, votes: 2 },
		]);
	});
});
