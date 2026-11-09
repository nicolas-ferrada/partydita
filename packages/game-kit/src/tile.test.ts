// An answer tile's parts, as the production client draws Trivia's options: the letter and the color
// of its place on screen, the colors and the marks of the right answer and of the player's own,
// what a screen reader says of it, and the faces it shows of who picked it.
import { translator } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { ICONS } from './icons';
import { facesOf, TILE_LOOKS, tileColor, tileLabel, tileLetter, tileMark } from './tile';

const en = translator('en');
const es = translator('es');

describe('the answer tile', () => {
	it('takes the letter and the color of its place on screen, A to D', () => {
		expect([0, 1, 2, 3].map(tileLetter)).toEqual(['A', 'B', 'C', 'D']);
		expect([0, 1, 2, 3].map((place) => tileColor(place, 'open'))).toEqual([
			'pink',
			'sky',
			'yellow',
			'lilac',
		]);
	});

	it('goes round the four again past the fourth place', () => {
		expect(tileLetter(4)).toBe('A');
		expect(tileColor(5, 'open')).toBe('sky');
	});

	it('keeps its place’s color but when it’s the right answer, in mint, or the player’s wrong one, in coral', () => {
		for (const look of ['open', 'mine', 'dimmed', 'neutral'] as const) {
			expect(tileColor(2, look), look).toBe('yellow');
		}
		expect(tileColor(2, 'right')).toBe('mint');
		expect(tileColor(2, 'wrong')).toBe('coral');
	});

	it('marks the right answer, the player’s wrong one and the player’s pick at its end, and no other', () => {
		expect(tileMark('right')).toBe(ICONS.checkCircle);
		expect(tileMark('wrong')).toBe(ICONS.cancel);
		expect(tileMark('mine')).toBe(ICONS.radioChecked);
		for (const look of ['open', 'dimmed', 'neutral'] as const)
			expect(tileMark(look), look).toBeNull();
	});

	it('says its letter and its words, and whether it’s the right answer or the player’s own', () => {
		const said = TILE_LOOKS.map((look) => tileLabel(en, 1, 'Lima', look));
		expect(said).toEqual([
			'Option B: Lima',
			'Option B: Lima. Your answer',
			'Option B: Lima',
			'Option B: Lima. Right answer',
			'Option B: Lima. Your answer',
			'Option B: Lima',
		]);
		expect(tileLabel(es, 3, 'Quito', 'right')).toBe('Opción D: Quito. Respuesta correcta');
		expect(tileLabel(es, 0, 'Quito', 'wrong')).toBe('Opción A: Quito. Tu respuesta');
	});

	it('shows up to four faces of who picked it, then how many more', () => {
		expect(facesOf([])).toEqual({ shown: [], more: 0 });
		expect(facesOf(['a', 'b', 'c', 'd'])).toEqual({ shown: ['a', 'b', 'c', 'd'], more: 0 });
		expect(facesOf(['a', 'b', 'c', 'd', 'e', 'f'])).toEqual({
			shown: ['a', 'b', 'c', 'd'],
			more: 2,
		});
	});
});
