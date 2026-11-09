import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI } from './fixtures';
import { doneOf, progressOf, refilled } from './categoryWrite';

const PLAYERS = [ANA, BETO, CARO, DANI];

describe('progressOf', () => {
	it('counts who is done out of the seated players who are in', () => {
		const away = (id: string) => id === DANI;
		expect(progressOf({ players: PLAYERS, ready: [ANA] }, away)).toEqual({ done: 1, total: 3 });
		expect(progressOf({ players: PLAYERS, ready: [] }, () => false)).toEqual({
			done: 0,
			total: 4,
		});
	});

	it('counts one who is done and stepped away among them', () => {
		const away = (id: string) => id === ANA || id === DANI;
		expect(progressOf({ players: PLAYERS, ready: [ANA, BETO] }, away)).toEqual({
			done: 2,
			total: 3,
		});
	});
});

describe('doneOf', () => {
	it('is done once the room counts the player and their private view holds their category', () => {
		expect(doneOf({ ready: [ANA, BETO] }, BETO, 'Things in a fridge')).toBe(true);
		expect(doneOf({ ready: [ANA] }, BETO, 'Things in a fridge')).toBe(false);
		expect(doneOf({ ready: [BETO] }, BETO, null)).toBe(false);
	});
});

describe('refilled', () => {
	it('fills an empty field back with the category the player wrote', () => {
		expect(refilled('', 'Things in a fridge', false)).toBe('Things in a fridge');
	});

	it('never writes over what the player typed', () => {
		expect(refilled('Kitchen', 'Things in a fridge', false)).toBe('Kitchen');
	});

	it('leaves the field alone while a category is on its way, or with none written', () => {
		expect(refilled('', 'Things in a fridge', true)).toBe('');
		expect(refilled('', null, false)).toBe('');
	});
});
