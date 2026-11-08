import { describe, expect, it } from 'vitest';
import { ballotOf, suspectOf, suspicionsOn } from './ballot';
import { ANA, BETO, CARO, DANI } from './fixtures';

const players = [ANA, BETO, CARO, DANI];

describe('ballotOf', () => {
	it('lets the player vote for every seated player but themselves, in the room’s order', () => {
		expect(ballotOf({ players, runoff: false, candidates: null }, BETO)).toEqual([ANA, CARO, DANI]);
	});

	it('lets them vote only among the tied in a runoff, still in the room’s order', () => {
		expect(ballotOf({ players, runoff: true, candidates: [ANA, BETO] }, BETO)).toEqual([ANA]);
		expect(ballotOf({ players, runoff: true, candidates: [DANI, ANA] }, BETO)).toEqual([ANA, DANI]);
	});
});

describe('suspicionsOn', () => {
	it('counts how many point at each player, never who', () => {
		const counts = suspicionsOn({
			players,
			suspicions: { [DANI]: ANA, [BETO]: ANA, [ANA]: CARO },
		});
		expect([...counts]).toEqual([
			[CARO, 1],
			[ANA, 2],
		]);
	});

	it('takes no mark from a name that isn’t one of the marks', () => {
		expect(suspicionsOn({ players: ['constructor'], suspicions: {} }).size).toBe(0);
	});
});

describe('suspectOf', () => {
	it('says whom the player points at, or nobody', () => {
		expect(suspectOf({ suspicions: { [BETO]: DANI } }, BETO)).toBe(DANI);
		expect(suspectOf({ suspicions: { [ANA]: DANI } }, BETO)).toBeNull();
		expect(suspectOf({ suspicions: {} }, 'constructor')).toBeNull();
	});
});
