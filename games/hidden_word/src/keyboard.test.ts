import { describe, expect, it } from 'vitest';
import { keyGrid, keyLook, qwertyRows } from './keyboard';

const SPANISH = 'abcdefghijklmnñopqrstuvwxyz';
const ENGLISH = 'abcdefghijklmnopqrstuvwxyz';

const letters = (rows: readonly (readonly string[])[]) => rows.map((row) => row.join(''));

describe('the keys’ rows', () => {
	it('are a phone’s QWERTY in the view’s alphabet, with Ñ in Spanish', () => {
		expect(letters(qwertyRows(SPANISH))).toEqual(['qwertyuiop', 'asdfghjklñ', 'zxcvbnm']);
		expect(letters(qwertyRows(ENGLISH))).toEqual(['qwertyuiop', 'asdfghjkl', 'zxcvbnm']);
	});

	it('put a letter of the alphabet that’s in no row at the end of the last', () => {
		expect(letters(qwertyRows(`${ENGLISH}ç`))).toEqual(['qwertyuiop', 'asdfghjkl', 'zxcvbnmç']);
	});

	it('leave out a letter the alphabet doesn’t have, and a row left empty', () => {
		expect(letters(qwertyRows('aeiou'))).toEqual(['euio', 'a']);
	});
});

describe('the keys’ grid', () => {
	it('gives every key the same width, two half keys, and centers the shorter rows', () => {
		const grid = keyGrid(ENGLISH, false);
		expect(grid.columns).toBe(20);
		expect(grid.keys.filter((key) => key.row === 1).map((key) => key.column)).toEqual([
			1, 3, 5, 7, 9, 11, 13, 15, 17, 19,
		]);
		// Nine keys take 18 half keys of 20: one is left on each side.
		expect(grid.keys.find((key) => key.letter === 'a')).toEqual({
			letter: 'a',
			row: 2,
			column: 2,
			span: 2,
		});
		expect(grid.keys.find((key) => key.letter === 'z')).toMatchObject({ row: 3, column: 4 });
		expect(grid.keys.every((key) => key.span === 2)).toBe(true);
	});

	it('ends the last row with the erase key, a key and a half wide, while the word is risked', () => {
		const grid = keyGrid(SPANISH, true);
		const last = grid.keys.filter((key) => key.row === 3);
		expect(last.map((key) => key.letter)).toEqual(['z', 'x', 'c', 'v', 'b', 'n', 'm', null]);
		// Seven keys and the erase key take 17 half keys of 20.
		expect(last[0]).toMatchObject({ column: 2 });
		expect(last.at(-1)).toEqual({ letter: null, row: 3, column: 16, span: 3 });
	});

	it('has a key for every letter of the alphabet, once', () => {
		const keys = keyGrid(SPANISH, false).keys.map((key) => key.letter);
		expect([...keys].sort()).toEqual([...SPANISH].sort());
	});
});

describe('a key’s look', () => {
	const view = { guessed: ['a', 'x', 'r'], hits: ['a', 'r'] };

	it('is a hit for an asked letter that’s in the word, and a miss for one that isn’t', () => {
		expect(keyLook('a', view)).toBe('hit');
		expect(keyLook('x', view)).toBe('miss');
		expect(keyLook('q', view)).toBe('free');
	});
});
