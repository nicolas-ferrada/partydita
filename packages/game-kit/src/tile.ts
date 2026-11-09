// An answer tile's parts, as the production client draws Trivia's options: the letter and the color
// of its place on screen, whatever option lands there, the colors and the marks of the right answer
// and of the player's own, what a screen reader says of it, and how many faces of who picked it
// show before how many more.
import { ICONS, type IconShape } from './icons';
import type { PaletteColor } from './palette';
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

/** Each place's color, in the places' order. */
const PLACE_COLORS = ['pink', 'sky', 'yellow', 'lilac'] as const satisfies readonly PaletteColor[];

/** The faces a tile shows of who picked it, before how many more. */
const FACES = 4;

/** The letter of the place `place` on screen, from 0, past the fourth going round again. */
export function tileLetter(place: number): string {
	return TILE_LETTERS[place % TILE_LETTERS.length] ?? TILE_LETTERS[0];
}

/** A tile's fill: its place's color, or mint as the right answer and coral as the player's wrong one. */
export function tileColor(place: number, look: TileLook): PaletteColor {
	if (look === 'right') return 'mint';
	if (look === 'wrong') return 'coral';
	return PLACE_COLORS[place % PLACE_COLORS.length] ?? PLACE_COLORS[0];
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
