// How the match's podium ranks it, as the production client orders it: by the server's match points,
// equal ones by more rounds won, the tiebreak the server settles a win by, then in the room's order,
// the audience's seat after the players once it scored; sharing their place unless the server named
// one of them the winner.
import { standingsIn } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI } from './fixtures';
import { rankingOf, roundsWonOf } from './ranked';

/** A match's end with these totals, rounds won and winners, in the room's order Ana to Dani. */
const viewOf = (
	scores: Readonly<Record<string, number>>,
	wins: Readonly<Record<string, number>>,
	winners: readonly string[],
	players: readonly string[] = [ANA, BETO, CARO, DANI],
) => ({ players, scores, wins, winners });

/** Each one's id and place, in the order they're ranked. */
const ranked = (view: ReturnType<typeof viewOf>): string[] =>
	standingsIn(view, rankingOf(view)).map(({ id, place }) => `${place}. ${id}`);

describe('rankingOf', () => {
	it('orders equal totals by more rounds won, still sharing their place', () => {
		const view = viewOf(
			{ [ANA]: 30, [BETO]: 17, [CARO]: 17, [DANI]: 17 },
			{ [ANA]: 2, [BETO]: 0, [CARO]: 2, [DANI]: 1 },
			[ANA],
		);
		expect(ranked(view)).toEqual([`1. ${ANA}`, `2. ${CARO}`, `2. ${DANI}`, `2. ${BETO}`]);
	});

	it('keeps the room’s order where the rounds won are equal too', () => {
		const view = viewOf(
			{ [ANA]: 7, [BETO]: 20, [CARO]: 7, [DANI]: 7 },
			{ [ANA]: 0, [BETO]: 2, [CARO]: 0, [DANI]: 0 },
			[BETO],
		);
		expect(ranked(view)).toEqual([`1. ${BETO}`, `2. ${ANA}`, `2. ${CARO}`, `2. ${DANI}`]);
	});

	it('puts the winner of a tie at the top, settled by more rounds won, alone in the first place', () => {
		const view = viewOf(
			{ [ANA]: 24, [BETO]: 24, [CARO]: 10, [DANI]: 0 },
			{ [ANA]: 1, [BETO]: 2, [CARO]: 1, [DANI]: 0 },
			[BETO],
		);
		expect(ranked(view)).toEqual([`1. ${BETO}`, `2. ${ANA}`, `3. ${CARO}`, `4. ${DANI}`]);
	});

	it('shares the first place where the server shares the win', () => {
		const view = viewOf(
			{ [ANA]: 24, [BETO]: 10, [CARO]: 24, [DANI]: 0 },
			{ [ANA]: 2, [BETO]: 1, [CARO]: 2, [DANI]: 0 },
			[ANA, CARO],
		);
		expect(ranked(view)).toEqual([`1. ${ANA}`, `1. ${CARO}`, `3. ${BETO}`, `4. ${DANI}`]);
	});

	it('ranks the audience’s seat after the players once it scored, by its rounds won too', () => {
		const scored = viewOf(
			{ [ANA]: 20, [BETO]: 10, [CARO]: 10, [DANI]: 0, [AUDIENCE_SEAT]: 10 },
			{ [ANA]: 2, [AUDIENCE_SEAT]: 1 },
			[ANA],
		);
		expect(ranked(scored)).toEqual([
			`1. ${ANA}`,
			`2. ${AUDIENCE_SEAT}`,
			`2. ${BETO}`,
			`2. ${CARO}`,
			`5. ${DANI}`,
		]);
		const level = viewOf(
			{ [ANA]: 20, [BETO]: 10, [CARO]: 10, [DANI]: 0, [AUDIENCE_SEAT]: 10 },
			{ [ANA]: 2 },
			[ANA],
		);
		expect(ranked(level)).toEqual([
			`1. ${ANA}`,
			`2. ${BETO}`,
			`2. ${CARO}`,
			`2. ${AUDIENCE_SEAT}`,
			`5. ${DANI}`,
		]);
	});

	it('leaves out the audience’s seat until it scored, and one who left, whose points the view keeps', () => {
		const view = viewOf(
			{ [ANA]: 20, [BETO]: 10, [CARO]: 30, [DANI]: 0 },
			{ [ANA]: 2, [CARO]: 3, [AUDIENCE_SEAT]: 1 },
			[ANA],
			[ANA, BETO, DANI],
		);
		expect(ranked(view)).toEqual([`1. ${ANA}`, `2. ${BETO}`, `3. ${DANI}`]);
	});
});

describe('roundsWonOf', () => {
	it('counts the rounds won as the view does, none where it has none, never Object’s own keys', () => {
		const view = { wins: { [ANA]: 3, [BETO]: 0 } };
		expect(roundsWonOf(view, ANA)).toBe(3);
		expect(roundsWonOf(view, BETO)).toBe(0);
		expect(roundsWonOf(view, CARO)).toBe(0);
		expect(roundsWonOf(view, 'constructor')).toBe(0);
	});
});
