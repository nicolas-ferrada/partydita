import { describe, expect, it } from 'vitest';
import { leftOf, typedOn, withLetter, withoutLast } from './risk';

// "POLAR BEAR", its P, L and B hidden.
const BOARD = [null, 'O', null, 'A', 'R', ' ', null, 'E', 'A', 'R'];

describe('the word risked', () => {
	it('is the turn’s alone: a new turn closes it', () => {
		const risk = { turn: 7, typed: ['p'] };
		expect(typedOn(risk, 7)).toEqual(['p']);
		expect(typedOn(risk, 8)).toBeNull();
		expect(typedOn(null, 7)).toBeNull();
	});

	it('fills the hidden tiles in order, and no more than there are', () => {
		let risk = { turn: 7, typed: [] as readonly string[] };
		expect(leftOf(risk, BOARD)).toBe(3);
		for (const letter of ['p', 'l', 'b', 'x']) risk = withLetter(risk, BOARD, letter);
		expect(risk).toEqual({ turn: 7, typed: ['p', 'l', 'b'] });
		expect(leftOf(risk, BOARD)).toBe(0);
	});

	it('erases its last letter, and nothing once it’s empty', () => {
		const risk = { turn: 7, typed: ['p', 'l'] };
		expect(withoutLast(risk)).toEqual({ turn: 7, typed: ['p'] });
		expect(withoutLast({ turn: 7, typed: [] })).toEqual({ turn: 7, typed: [] });
	});
});
