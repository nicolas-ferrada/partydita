import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, CLUES, DANI, ZOE } from './fixtures';
import { clueWaitOf, cluesLine, cluesOf, turnCame } from './words';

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

describe('turnCame', () => {
	// The first lap, Caro and Dani done, Ana's turn missed, Beto's now.
	const turns = { clues: CLUES.slice(0, 3), currentTurn: BETO };

	it('says the turn came to the one whose turn it is, and to whoever gave or missed a clue', () => {
		expect(turnCame(turns, BETO)).toBe(true);
		expect(turnCame(turns, CARO)).toBe(true);
		expect(turnCame(turns, ANA)).toBe(true);
	});

	it('says it hasn’t come to one still waiting for it, nor to one with no turn', () => {
		expect(turnCame({ clues: [], currentTurn: CARO }, BETO)).toBe(false);
		expect(turnCame(turns, ZOE)).toBe(false);
	});
});

describe('clueWaitOf', () => {
	// The first lap, Caro and Dani done, Ana's turn missed, Beto's now.
	const turns = { clues: CLUES.slice(0, 3), currentTurn: BETO, order: [CARO, DANI, ANA, BETO] };

	it('says the one whose turn it is writes, with clues of an earlier lap or none', () => {
		expect(clueWaitOf(turns, BETO)).toBe('writing');
		expect(clueWaitOf({ ...turns, currentTurn: CARO }, CARO)).toBe('writing');
	});

	it('says one with a turn this round and no clue yet waits for it', () => {
		expect(clueWaitOf({ ...turns, clues: [], currentTurn: CARO }, DANI)).toBe('waiting');
		expect(clueWaitOf({ ...turns, clues: [], currentTurn: CARO }, BETO)).toBe('waiting');
	});

	it('says nothing more of one who gave a clue, or missed their turn', () => {
		expect(clueWaitOf(turns, CARO)).toBeNull();
		expect(clueWaitOf(turns, ANA)).toBeNull();
	});

	it('says nothing of one with no turn this round', () => {
		expect(clueWaitOf(turns, ZOE)).toBeNull();
		expect(clueWaitOf({ ...turns, currentTurn: null }, ZOE)).toBeNull();
	});
});
