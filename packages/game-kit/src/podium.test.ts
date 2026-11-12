// The podium every game's end stands, from the server's totals in order: the best three who scored,
// a tie sharing its place and its step, fewer steps with fewer who scored, and none where nobody did.
import { describe, expect, it } from 'vitest';
import { podiumOf, stepOf } from './podium';
import { standingsOf } from './standings';

const ANA = 'p-ana';
const BETO = 'p-beto';
const CARO = 'p-caro';
const DANI = 'p-dani';
const ORDER = [ANA, BETO, CARO, DANI];

/** The podium of these totals, as id and place each, best first. */
const placesOf = (totals: Readonly<Record<string, number>>, winners: readonly string[] = []) =>
	podiumOf(standingsOf(totals, ORDER, winners)).map(({ id, place }) => [id, place]);

describe('podiumOf', () => {
	it('stands the best three, best first, and leaves the rest to the ranking', () => {
		expect(placesOf({ [ANA]: 3, [BETO]: 9, [CARO]: 5, [DANI]: 1 })).toEqual([
			[BETO, 1],
			[CARO, 2],
			[ANA, 3],
		]);
	});

	it('shares a place among a tie, on the same height of step', () => {
		expect(placesOf({ [ANA]: 15, [BETO]: 15, [CARO]: 6, [DANI]: 4 })).toEqual([
			[ANA, 1],
			[BETO, 1],
			[CARO, 3],
		]);
		expect(placesOf({ [ANA]: 9, [BETO]: 5, [CARO]: 5, [DANI]: 5 })).toEqual([
			[ANA, 1],
			[BETO, 2],
			[CARO, 2],
		]);
	});

	it('stands only three of a tie wider than the podium, the rest ranked under it', () => {
		expect(placesOf({ [ANA]: 4, [BETO]: 4, [CARO]: 4, [DANI]: 4 })).toEqual([
			[ANA, 1],
			[BETO, 1],
			[CARO, 1],
		]);
	});

	it('puts a broken tie’s winners alone first, as the standings do', () => {
		expect(placesOf({ [ANA]: 30, [BETO]: 30, [CARO]: 10 }, [BETO])).toEqual([
			[BETO, 1],
			[ANA, 2],
			[CARO, 3],
		]);
	});

	it('has fewer steps with fewer players, one for one alone', () => {
		expect(placesOf({ [ANA]: 3, [DANI]: 9 })).toEqual([
			[DANI, 1],
			[ANA, 2],
		]);
		expect(placesOf({ [CARO]: 2 })).toEqual([[CARO, 1]]);
	});

	it('stands only who scored, as where a game ended early with one who had', () => {
		expect(placesOf({ [ANA]: 0, [BETO]: 7, [CARO]: 0 })).toEqual([[BETO, 1]]);
		expect(placesOf({ [ANA]: 4, [BETO]: 2, [CARO]: 0, [DANI]: 0 })).toEqual([
			[ANA, 1],
			[BETO, 2],
		]);
	});

	it('stands nobody where nobody scored, so that no podium of zeros shows', () => {
		expect(placesOf({ [ANA]: 0, [BETO]: 0, [CARO]: 0 })).toEqual([]);
		expect(placesOf({ [ANA]: 0, [BETO]: 0 }, [ANA, BETO])).toEqual([]);
		expect(podiumOf([])).toEqual([]);
	});
});

describe('stepOf', () => {
	it('raises the first place highest, then the second, and the third and any lower alike', () => {
		expect([1, 2, 3, 4].map(stepOf)).toEqual([0, 1, 2, 2]);
	});
});
