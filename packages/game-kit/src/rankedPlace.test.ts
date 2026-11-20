// Where each row of a ranked list stands, in one column and in two, row by row.
import { describe, expect, it } from 'vitest';
import { rankedPlaceOf, rankedRowsOf } from './rankedPlace';

describe('rankedPlaceOf', () => {
	it('stands each place in its own row in one column', () => {
		expect([0, 1, 2, 8].map((index) => rankedPlaceOf(index).one)).toEqual([0, 1, 2, 8]);
	});

	it('pairs the places row by row in two columns, the first at the left', () => {
		expect([0, 1, 2, 3, 4].map(rankedPlaceOf)).toEqual([
			{ one: 0, two: 0, side: 0 },
			{ one: 1, two: 0, side: 1 },
			{ one: 2, two: 1, side: 0 },
			{ one: 3, two: 1, side: 1 },
			{ one: 4, two: 2, side: 0 },
		]);
	});
});

describe('rankedRowsOf', () => {
	it('takes a row a place in one column, and a row two places in two, the last one alone', () => {
		expect(rankedRowsOf(0)).toEqual({ one: 0, two: 0 });
		expect(rankedRowsOf(1)).toEqual({ one: 1, two: 1 });
		expect(rankedRowsOf(4)).toEqual({ one: 4, two: 2 });
		expect(rankedRowsOf(9)).toEqual({ one: 9, two: 5 });
	});
});
