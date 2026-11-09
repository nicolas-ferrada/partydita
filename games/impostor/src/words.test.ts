import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, CLUES, DANI } from './fixtures';
import { cluesLine, cluesOf } from './words';

const view = { clues: [...CLUES, { by: CARO, lap: 2, turn: 4, text: 'sweet' }] };

describe('cluesOf', () => {
	it('lists a player’s clues this round in order, a missed turn as none', () => {
		expect(cluesOf(view, CARO)).toEqual(['red', 'sweet']);
		expect(cluesOf(view, ANA)).toEqual([null]);
		expect(cluesOf({ clues: [] }, DANI)).toEqual([]);
	});
});

describe('cluesLine', () => {
	it('puts them on one line, a missed one in words', () => {
		expect(cluesLine(view, CARO, 'no clue')).toBe('red · sweet');
		expect(cluesLine(view, ANA, 'no clue')).toBe('no clue');
		expect(cluesLine(view, BETO, 'no clue')).toBe('pie filling');
	});
});
