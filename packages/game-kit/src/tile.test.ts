// An answer option's parts: the letter and the gradient of its place on screen, the ring and the
// mark of the right answer, of the player's wrong one and of their pick, what a screen reader says
// of it, and the faces it shows of who picked it.
import { translator } from '@partydita/core';
import { ACCENT, COLOR, OPTIONS, themeProperties } from '@partydita/ui/theme';
import { describe, expect, it } from 'vitest';
import { ICONS } from './icons';
import {
	facesOf,
	optionFill,
	TILE_LOOKS,
	tileFaded,
	tileLabel,
	tileLetter,
	tileMark,
	tileRing,
} from './tile';

const en = translator('en');
const es = translator('es');

/** The colors a fill, as `optionFill` writes it, is drawn in, as the page reads its property. */
function colorsOf(fill: string): string[] {
	const name = /^var\((--ui-option-\d)\)$/.exec(fill)?.[1];
	const gradient = name === undefined ? undefined : themeProperties('phone')[name];
	return [...(gradient ?? '').matchAll(/#[\da-f]{6}/gi)].map(([hex]) => hex.toUpperCase());
}

describe('the answer tile', () => {
	it('takes the letter and the gradient of its place on screen, A to D, each its own pair', () => {
		expect([0, 1, 2, 3].map(tileLetter)).toEqual(['A', 'B', 'C', 'D']);
		expect([0, 1, 2, 3].map((place) => colorsOf(optionFill(place)))).toEqual(
			OPTIONS.map(([from, to]) => [from, to]),
		);
		expect([0, 1, 2, 3].map((place) => colorsOf(optionFill(place)))).toEqual([
			[ACCENT.pink, ACCENT.coral],
			[ACCENT.sky, ACCENT.blue],
			[COLOR.success, ACCENT.teal],
			[ACCENT.lilac, ACCENT.violet],
		]);
	});

	it('draws none of them in the main action’s yellow', () => {
		for (const place of [0, 1, 2, 3]) {
			expect(colorsOf(optionFill(place))).not.toContain(COLOR.primary);
		}
	});

	it('goes round the four again past the fourth place', () => {
		expect(tileLetter(4)).toBe('A');
		expect(optionFill(5)).toBe(optionFill(1));
	});

	it('keeps its place’s gradient however it stands, telling how by its ring and its mark', () => {
		expect(TILE_LOOKS.map(tileRing)).toEqual([null, 'selected', null, 'success', 'danger', null]);
		expect(tileMark('right')).toBe(ICONS.checkCircle);
		expect(tileMark('wrong')).toBe(ICONS.cancel);
		expect(tileMark('mine')).toBe(ICONS.radioChecked);
		for (const look of ['open', 'dimmed', 'neutral'] as const) {
			expect(tileMark(look), look).toBeNull();
		}
	});

	it('fades only what’s spent or beside the point, never the pick, the right or the wrong one', () => {
		expect(TILE_LOOKS.filter(tileFaded)).toEqual(['dimmed', 'neutral']);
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
		expect(tileLabel(es, 3, 'Quito', 'right')).toBe(
			`${es('kit.option', { letter: 'D', text: 'Quito' })}. ${es('kit.rightAnswer')}`,
		);
		expect(tileLabel(es, 0, 'Quito', 'wrong')).toBe(
			`${es('kit.option', { letter: 'A', text: 'Quito' })}. ${es('kit.yourAnswer')}`,
		);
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
