// How Trivia's game end ranks its players, as the production client orders them: by the server's
// totals, equal ones by more right answers, then in the room's order, sharing their place unless the
// server named one of them the winner.
import { standingsIn } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI } from './fixtures';
import { rankingOf } from './ranked';

/** A game's end with these totals, right answers and winners, in the room's order Ana to Dani. */
const viewOf = (
	scores: Readonly<Record<string, number>>,
	right: Readonly<Record<string, number>>,
	winners: readonly string[],
) => ({ players: [ANA, BETO, CARO, DANI], scores, right, winners });

/** Each one's id and place, in the order they're ranked. */
const ranked = (view: ReturnType<typeof viewOf>): string[] =>
	standingsIn(view, rankingOf(view)).map(({ id, place }) => `${place}. ${id}`);

describe('rankingOf', () => {
	it('orders equal totals by more right answers, still sharing their place', () => {
		const view = viewOf(
			{ [ANA]: 3000, [BETO]: 2000, [CARO]: 2000, [DANI]: 2000 },
			{ [ANA]: 3, [BETO]: 2, [CARO]: 4, [DANI]: 3 },
			[ANA],
		);
		expect(ranked(view)).toEqual([`1. ${ANA}`, `2. ${CARO}`, `2. ${DANI}`, `2. ${BETO}`]);
	});

	it('keeps the room’s order where the right answers are equal too', () => {
		const view = viewOf(
			{ [ANA]: 900, [BETO]: 2000, [CARO]: 900, [DANI]: 900 },
			{ [ANA]: 1, [BETO]: 2, [CARO]: 1, [DANI]: 1 },
			[BETO],
		);
		expect(ranked(view)).toEqual([`1. ${BETO}`, `2. ${ANA}`, `2. ${CARO}`, `2. ${DANI}`]);
	});

	it('puts the winner of a tie at the top, settled by more right answers, alone in the first place', () => {
		const view = viewOf(
			{ [ANA]: 5000, [BETO]: 5000, [CARO]: 1000, [DANI]: 0 },
			{ [ANA]: 4, [BETO]: 5, [CARO]: 1, [DANI]: 0 },
			[BETO],
		);
		expect(ranked(view)).toEqual([`1. ${BETO}`, `2. ${ANA}`, `3. ${CARO}`, `4. ${DANI}`]);
	});

	it('shares the first place where the server shares the win', () => {
		const view = viewOf(
			{ [ANA]: 5000, [BETO]: 1000, [CARO]: 5000, [DANI]: 0 },
			{ [ANA]: 5, [BETO]: 1, [CARO]: 5, [DANI]: 0 },
			[ANA, CARO],
		);
		expect(ranked(view)).toEqual([`1. ${ANA}`, `1. ${CARO}`, `3. ${BETO}`, `4. ${DANI}`]);
	});

	it('counts one the view gives no right answers as none', () => {
		const view = viewOf({ [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 }, { [CARO]: 1 }, [
			ANA,
			BETO,
			CARO,
			DANI,
		]);
		expect(ranked(view)[0]).toBe(`1. ${CARO}`);
	});
});
