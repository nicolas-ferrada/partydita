import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { bestAtTable, madeBest } from './best';
import { ANA, BETO, CARO, DANI } from './fixtures';

const PLAYERS = [ANA, BETO, CARO, DANI];

describe('madeBest', () => {
	it('is true for whoever scored the most in the round, a tie included', () => {
		const result = { points: { [ANA]: 25, [BETO]: 25, [CARO]: 10 } };
		expect(madeBest(result, ANA)).toBe(true);
		expect(madeBest(result, BETO)).toBe(true);
		expect(madeBest(result, CARO)).toBe(false);
		expect(madeBest(result, DANI)).toBe(false);
	});

	it('is false for everyone when nobody scored', () => {
		const result = { points: { [ANA]: 0, [BETO]: 0 } };
		expect(madeBest(result, ANA)).toBe(false);
		expect(madeBest({ points: {} }, ANA)).toBe(false);
	});

	it("counts the audience's seat among those who score, and never Object's own keys", () => {
		const result = { points: { [AUDIENCE_SEAT]: 30, [BETO]: 25 } };
		expect(madeBest(result, BETO)).toBe(false);
		expect(madeBest(result, AUDIENCE_SEAT)).toBe(true);
		expect(madeBest({ points: { [BETO]: 5 } }, 'constructor')).toBe(false);
	});
});

describe('bestAtTable', () => {
	it('names those at the table who made the round’s best, in the room’s order', () => {
		const result = { points: { [DANI]: 20, [ANA]: 5, [BETO]: 20 } };
		expect(bestAtTable(PLAYERS, result)).toEqual([BETO, DANI]);
	});

	it('names nobody when nobody scored, or when the best was made away from the table', () => {
		expect(bestAtTable(PLAYERS, { points: { [ANA]: 0, [BETO]: 0 } })).toEqual([]);
		// The audience's seat, or one who left, scored the most: nobody at the table made it.
		expect(bestAtTable(PLAYERS, { points: { [AUDIENCE_SEAT]: 30, [BETO]: 25 } })).toEqual([]);
		expect(bestAtTable(PLAYERS, { points: { 'p-gone': 30, [BETO]: 25 } })).toEqual([]);
	});
});
