import { describe, expect, it } from 'vitest';
import { namesList } from './names';

describe('namesList', () => {
	it('lists names as a sentence does, the last after the language’s and', () => {
		expect(namesList(['Ana'], 'and')).toBe('Ana');
		expect(namesList(['Ana', 'Beto'], 'y')).toBe('Ana y Beto');
		expect(namesList(['Ana', 'Beto', 'Caro'], 'and')).toBe('Ana, Beto and Caro');
		expect(namesList([], 'and')).toBe('');
	});
});
