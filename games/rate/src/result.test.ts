import type { RatedBut } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI } from './fixtures';
import { highlightsOf } from './result';

/** A revealed but of the round, by `by`, whose number was `target`. */
const but = (id: number, by: string, target: number): RatedBut => ({
	id,
	text: `but ${id}`,
	by,
	target,
	guesses: {},
	average: null,
	miss: null,
	points: {},
	writer: 0,
});

const rated = [but(0, CARO, 2), but(1, ANA, 9), but(2, BETO, 5), but(3, DANI, 1)];

describe('highlightsOf', () => {
	it('names the clearest buts in the result’s order, then the one the table missed most', () => {
		expect(highlightsOf({ rated }, { clear: [3, 1], missed: 0 })).toEqual([
			{ kind: 'clear', but: rated[3] },
			{ kind: 'clear', but: rated[1] },
			{ kind: 'missed', but: rated[0] },
		]);
	});

	it('names only one kind where the result has only that, and none where it has neither', () => {
		expect(highlightsOf({ rated }, { clear: [2], missed: null })).toEqual([
			{ kind: 'clear', but: rated[2] },
		]);
		expect(highlightsOf({ rated }, { clear: [], missed: 2 })).toEqual([
			{ kind: 'missed', but: rated[2] },
		]);
		expect(highlightsOf({ rated }, { clear: [], missed: null })).toEqual([]);
	});

	it('leaves out a but the round’s revealed ones don’t hold, as one with no valid buts', () => {
		expect(highlightsOf({ rated: [] }, { clear: [0], missed: 1 })).toEqual([]);
		expect(highlightsOf({ rated }, { clear: [7, 1], missed: 9 })).toEqual([
			{ kind: 'clear', but: rated[1] },
		]);
	});
});
