// How 21's game end ranks its players, as the production client orders them: by the server's
// totals, equal ones by more hands won or tied, then in the room's order, sharing their place
// unless the server named one of them the winner.
import { standingsIn } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI } from './fixtures';
import { rankingOf } from './ranked';

/** A game's end with these totals, hands won and winners, in the room's order Ana to Dani. */
const viewOf = (
	scores: Readonly<Record<string, number>>,
	wins: Readonly<Record<string, number>>,
	winners: readonly string[],
) => ({ players: [ANA, BETO, CARO, DANI], scores, wins, winners });

/** Each one's id and place, in the order they're ranked. */
const ranked = (view: ReturnType<typeof viewOf>): string[] =>
	standingsIn(view, rankingOf(view)).map(({ id, place }) => `${place}. ${id}`);

describe('rankingOf', () => {
	it('orders equal totals by more hands won, still sharing their place', () => {
		const view = viewOf(
			{ [ANA]: 6, [BETO]: 4, [CARO]: 4, [DANI]: 4 },
			{ [ANA]: 5, [BETO]: 3, [CARO]: 4, [DANI]: 2 },
			[ANA],
		);
		expect(ranked(view)).toEqual([`1. ${ANA}`, `2. ${CARO}`, `2. ${BETO}`, `2. ${DANI}`]);
	});

	it('keeps the room’s order where the hands won are equal too', () => {
		const view = viewOf(
			{ [ANA]: 3, [BETO]: 7, [CARO]: 3, [DANI]: 3 },
			{ [ANA]: 3, [BETO]: 6, [CARO]: 3, [DANI]: 3 },
			[BETO],
		);
		expect(ranked(view)).toEqual([`1. ${BETO}`, `2. ${ANA}`, `2. ${CARO}`, `2. ${DANI}`]);
	});

	it('puts the winner of a tie at the top, settled by more hands won, alone in the first place', () => {
		// The last hand counted double: Ana's six points came in fewer hands than Beto's.
		const view = viewOf(
			{ [ANA]: 6, [BETO]: 6, [CARO]: 2, [DANI]: 0 },
			{ [ANA]: 4, [BETO]: 6, [CARO]: 2, [DANI]: 0 },
			[BETO],
		);
		expect(ranked(view)).toEqual([`1. ${BETO}`, `2. ${ANA}`, `3. ${CARO}`, `4. ${DANI}`]);
	});

	it('shares the first place where the server shares the win', () => {
		const view = viewOf(
			{ [ANA]: 5, [BETO]: 1, [CARO]: 5, [DANI]: 0 },
			{ [ANA]: 5, [BETO]: 1, [CARO]: 5, [DANI]: 0 },
			[ANA, CARO],
		);
		expect(ranked(view)).toEqual([`1. ${ANA}`, `1. ${CARO}`, `3. ${BETO}`, `4. ${DANI}`]);
	});

	it('counts one the view gives no hands won as none', () => {
		const view = viewOf({ [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 }, { [CARO]: 1 }, [
			ANA,
			BETO,
			CARO,
			DANI,
		]);
		expect(ranked(view)[0]).toBe(`1. ${CARO}`);
	});

	it('never reads Object’s own keys as hands won, for an id such as `constructor`', () => {
		const view = {
			players: ['constructor', ANA],
			scores: { constructor: 1, [ANA]: 1 },
			wins: { [ANA]: 1 },
			winners: ['constructor', ANA],
		};
		expect(standingsIn(view, rankingOf(view)).map(({ id }) => id)).toEqual([ANA, 'constructor']);
	});
});
