// The round just played, as the standings read it from the view: each one's place in it and the
// match points it gave them, nothing for one it didn't place or didn't count.
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, ZOE } from './fixtures';
import { lastRoundOf, placeIn, wonIn } from './standings';

const round = (
	game: string,
	places: Record<string, number | null>,
	points: Record<string, number>,
) => ({
	game,
	places,
	points,
	double: false,
});

describe('lastRoundOf', () => {
	it('is the last of the history, the round just played', () => {
		const first = round('rate', { [ANA]: 1 }, { [ANA]: 10 });
		const second = round('quiz', { [BETO]: 1 }, { [BETO]: 10 });
		expect(lastRoundOf({ history: [first, second] })).toBe(second);
		expect(lastRoundOf({ history: [first] })).toBe(first);
	});
});

describe('placeIn and wonIn', () => {
	const last = round(
		'quiz',
		{ [ANA]: 2, [BETO]: 1, [CARO]: 2, [DANI]: null },
		{ [ANA]: 7, [BETO]: 10, [CARO]: 7, [DANI]: 0 },
	);

	it('read each one’s place and points won as the view has them', () => {
		expect([ANA, BETO, CARO].map((id) => placeIn(last, id))).toEqual([2, 1, 2]);
		expect([ANA, BETO, CARO].map((id) => wonIn(last, id))).toEqual([7, 10, 7]);
	});

	it('give no place and nothing won to one the round didn’t place or didn’t count', () => {
		expect(placeIn(last, DANI)).toBeNull();
		expect(wonIn(last, DANI)).toBe(0);
		expect(placeIn(last, ZOE)).toBeNull();
		expect(wonIn(last, ZOE)).toBe(0);
		expect(placeIn(last, 'constructor')).toBeNull();
		expect(wonIn(last, 'constructor')).toBe(0);
	});
});
