// An answer option's parts: the letter and the gradient of its place on screen, whatever option
// lands there, the ring and the mark of how it stands, what a screen reader says of it, and how many
// faces of who picked it show before how many more.
import { ICONS, type IconShape } from './icons';
import type { KitTranslate } from './texts';

/**
 * How a tile stands:
 * - `open`: the player may pick it;
 * - `mine`: the player picked it, ringed, and it's spent;
 * - `dimmed`: the player picked another, or can't pick, faded and spent;
 * - `right`: the right answer, at the reveal;
 * - `wrong`: the player's wrong answer, at the reveal;
 * - `neutral`: any other at the reveal, faded.
 */
export const TILE_LOOKS = ['open', 'mine', 'dimmed', 'right', 'wrong', 'neutral'] as const;

export type TileLook = (typeof TILE_LOOKS)[number];

/** The places on screen by their letter, A first, which a keyboard's keys can pick by. */
export const TILE_LETTERS = ['A', 'B', 'C', 'D'] as const;

/** The faces a tile shows of who picked it, before how many more. */
const FACES = 4;

/** The letter of the place `place` on screen, from 0, past the fourth going round again. */
export function tileLetter(place: number): string {
	return TILE_LETTERS[place % TILE_LETTERS.length] ?? TILE_LETTERS[0];
}

/**
 * The fill of the place `place` on screen, from 0: the theme's option of its letter, A to D, the
 * same whatever option lands there and however it stands, so that its state is told by its ring and
 * its mark, never by its color alone. Past the fourth, it goes round again, as its letter does.
 */
export function optionFill(place: number): string {
	return `var(--ui-option-${(place % TILE_LETTERS.length) + 1})`;
}

/**
 * The ring around a tile, out of its edge: the player's pick in the theme's `selected`, the right
 * answer in `success` and the player's wrong one in `danger`; none on any other.
 */
export function tileRing(look: TileLook): 'selected' | 'success' | 'danger' | null {
	switch (look) {
		case 'mine':
			return 'selected';
		case 'right':
			return 'success';
		case 'wrong':
			return 'danger';
		default:
			return null;
	}
}

/** Whether a tile is spent or beside the point: drawn as anything that can't be used. */
export function tileFaded(look: TileLook): boolean {
	return look === 'dimmed' || look === 'neutral';
}

/** The mark at a tile's end: the right answer's check, the player's wrong one's cross, their pick's dot. */
export function tileMark(look: TileLook): IconShape | null {
	switch (look) {
		case 'right':
			return ICONS.checkCircle;
		case 'wrong':
			return ICONS.cancel;
		case 'mine':
			return ICONS.radioChecked;
		default:
			return null;
	}
}

/** What a screen reader says of a tile: its letter, its words, and whether it's right or the player's. */
export function tileLabel(kit: KitTranslate, place: number, text: string, look: TileLook): string {
	const option = kit('kit.option', { letter: tileLetter(place), text });
	if (look === 'right') return `${option}. ${kit('kit.rightAnswer')}`;
	if (look === 'mine' || look === 'wrong') return `${option}. ${kit('kit.yourAnswer')}`;
	return option;
}

/** Who a tile shows of those who picked it, in their order, and how many more there are. */
export function facesOf<Picker>(pickers: readonly Picker[]): {
	shown: readonly Picker[];
	more: number;
} {
	return { shown: pickers.slice(0, FACES), more: Math.max(0, pickers.length - FACES) };
}
