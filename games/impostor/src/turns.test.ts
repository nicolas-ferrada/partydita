import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, CLUES, DANI } from './fixtures';
import { clueTurns } from './turns';

const view = { order: [CARO, DANI, ANA, BETO], laps: 2, clues: CLUES.slice(0, 3) };

describe('clueTurns', () => {
	it('lists the clues so far, the turn on now and those to come, lap by lap', () => {
		expect(clueTurns(view, 3)).toEqual([
			[
				{ turn: 0, lap: 1, by: CARO, state: 'given', text: 'red' },
				{ turn: 1, lap: 1, by: DANI, state: 'given', text: 'crunchy' },
				{ turn: 2, lap: 1, by: ANA, state: 'missed', why: 'timeout' },
				{ turn: 3, lap: 1, by: BETO, state: 'now' },
			],
			[
				{ turn: 4, lap: 2, by: CARO, state: 'later' },
				{ turn: 5, lap: 2, by: DANI, state: 'later' },
				{ turn: 6, lap: 2, by: ANA, state: 'later' },
				{ turn: 7, lap: 2, by: BETO, state: 'later' },
			],
		]);
	});

	it('lists only the clues given and missed out of the clues', () => {
		expect(clueTurns(view, null)).toEqual([
			[
				{ turn: 0, lap: 1, by: CARO, state: 'given', text: 'red' },
				{ turn: 1, lap: 1, by: DANI, state: 'given', text: 'crunchy' },
				{ turn: 2, lap: 1, by: ANA, state: 'missed', why: 'timeout' },
			],
		]);
	});

	it('names a clue by who gave it, as the view says', () => {
		const swapped = { ...view, clues: [{ by: ANA, lap: 1, turn: 0, text: 'tart' }] };
		expect(clueTurns(swapped, null)).toEqual([
			[{ turn: 0, lap: 1, by: ANA, state: 'given', text: 'tart' }],
		]);
	});

	it('lists nothing with no order', () => {
		expect(clueTurns({ order: [], laps: 2, clues: [] }, 0)).toEqual([]);
	});
});
