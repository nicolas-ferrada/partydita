import { describe, expect, it } from 'vitest';
import { boardWords, tileSize, tilesOf } from './board';

// "POLAR BEAR", its P, L and B hidden.
const BOARD = [null, 'O', null, 'A', 'R', ' ', null, 'E', 'A', 'R'];

describe('the board', () => {
	it('groups its cells into words, split on spaces only, which never break', () => {
		const words = boardWords(BOARD, []);
		expect(words.map((word) => word.map((cell) => cell.index))).toEqual([
			[0, 1, 2, 3, 4],
			[6, 7, 8, 9],
		]);
		const hyphened = boardWords(['T', '-', null, 'E', 'X', ' ', 'O', '’', null], []);
		expect(hyphened.map((word) => word.length)).toEqual([5, 3]);
	});

	it('shows uncovered letters, hidden tiles, and separators with no tile', () => {
		const [rex] = boardWords(['T', '-', null, 'E', 'X'], []);
		expect(rex?.map((cell) => cell.kind)).toEqual([
			'shown',
			'separator',
			'hidden',
			'shown',
			'shown',
		]);
		expect(rex?.[0]).toEqual({ index: 0, kind: 'shown', text: 'T' });
		expect(rex?.[1]).toEqual({ index: 1, kind: 'separator', text: '-' });
		expect(rex?.[2]).toEqual({ index: 2, kind: 'hidden', text: '' });
	});

	it('writes the letters typed into the hidden tiles in order, uppercase', () => {
		const cells = boardWords(BOARD, ['p', 'ñ']).flat();
		expect(cells.filter((cell) => cell.kind === 'typed')).toEqual([
			{ index: 0, kind: 'typed', text: 'P' },
			{ index: 2, kind: 'typed', text: 'Ñ' },
		]);
		expect(cells.find((cell) => cell.index === 6)?.kind).toBe('hidden');
	});

	it('keeps an uncovered letter’s accents, as the server shows it', () => {
		const [word] = boardWords(['A', 'Ñ', 'O'], []);
		expect(word?.map((cell) => cell.kind)).toEqual(['shown', 'shown', 'shown']);
	});

	it('counts its tiles: its letters, hidden or not, and no separators', () => {
		expect(tilesOf(BOARD)).toBe(9);
		expect(tilesOf(['T', '-', null, 'E', 'X'])).toBe(4);
	});
});

describe('a tile’s size', () => {
	it('fits the longest word in the width, 4 px between tiles, from 12 to 44 px', () => {
		// "POLAR" in a phone's column, 358 px inside its padding: the tiles' largest.
		expect(tileSize(358, BOARD)).toBe(44);
		// Twelve letters in 300 px: (300 - 44) / 12.
		expect(tileSize(300, [...'ABCDEFGHIJKL'])).toBeCloseTo(256 / 12);
		expect(tileSize(100, [...'ABCDEFGHIJKL'])).toBe(12);
	});
});
