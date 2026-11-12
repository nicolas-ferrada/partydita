import { describe, expect, it } from 'vitest';
import { ANA, BETO } from './fixtures';
import { doneOf, refilled } from './categoryWrite';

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
