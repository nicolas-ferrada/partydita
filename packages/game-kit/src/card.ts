// A game's card, which the table's choice draws as the game's tile without loading the game, and
// the pieces every card's scene is drawn with, so that every scene shares one ink, one outline and
// one sparkle. Each game ships its own card beside its name (`games/<id>/src/card/`). Its own
// module, with nothing else of game-kit but the palette, so that the entry draws the tiles without
// loading any of game-kit's components.
import type { Locale } from '@partydita/core';
import { PALETTE, type PaletteColor } from './palette';

export interface GameCard {
	/** Its line under its name: what the game is, in a few words, in every language the app ships. */
	readonly line: { readonly [Each in Locale]: string };
	/** The palette's color its tile is filled with, under its scene. */
	readonly color: PaletteColor;
	/**
	 * Its scene: flat SVG shapes on a square SCENE units wide, from its top left, in the palette with
	 * the plaza's ink outline (`inked`), over the tile's color and a soft light behind its middle,
	 * which the tile draws. The page draws it as it is, so it holds shapes alone (`sceneProblems`).
	 */
	readonly scene: string;
}

/** The side of a scene's square, in its own units. */
export const SCENE = 120;

/** The colors of the props a scene paints that the palette has none for, as the plaza paints them. */
export const PROP = {
	/** The tables' wood: a signpost's post, a paddle's handle. */
	wood: '#C98042',
	/** A letter tile's face. */
	cream: '#FFF6E8',
	/** A cherry, a heart. */
	red: '#F23A4E',
} as const;

const FONT = 'Roboto, system-ui, -apple-system, Segoe UI, sans-serif';

// A sparkle's four points, 14 units across, around its center.
const SPARK =
	'M0,-7 C1,-1.5 1.5,-1 7,0 C1.5,1 1,1.5 0,7 C-1,1.5 -1.5,1 -7,0 C-1.5,-1 -1,-1.5 0,-7 Z';

/** The plaza's ink outline, as a shape's attributes: `width` units thick, its joins and caps round. */
export function inked(width = 3.5): string {
	return `stroke="${PALETTE.ink}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;
}

/** A white sparkle, centered at `x`, `y`, `scale` times its 14 units across. */
export function sparkle(x: number, y: number, scale = 1): string {
	return `<path transform="translate(${x},${y}) scale(${scale})" d="${SPARK}" fill="#fff"/>`;
}

/**
 * Heavy letters, as a letter tile's or a paddle's number: centered on `x`, on a baseline at `y`,
 * `size` units tall, in `fill`, with `extra` attributes after.
 */
export function letters(
	x: number,
	y: number,
	size: number,
	text: string,
	fill: string = PALETTE.ink,
	extra = '',
): string {
	const more = extra === '' ? '' : ` ${extra}`;
	return `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" text-anchor="middle" font-family="${FONT}" fill="${fill}"${more}>${text}</text>`;
}

// What a scene may not hold. Discord's policy refuses a style written in the markup, and a scene is
// drawn in the page as it is, so nothing in it may run or load. An id in it would be the page's, and
// the same scene drawn twice would repeat it, so it neither has one nor refers to one.
const REFUSED: readonly [RegExp, string][] = [
	[/\sstyle\s*=/i, 'a style attribute'],
	[/<style[\s>]/i, 'a style element'],
	[/<script[\s>]/i, 'a script'],
	[/\son[a-z]+\s*=/i, 'an event handler'],
	[/href\s*=/i, 'a link'],
	[/url\(/i, 'a reference'],
	[/\sid\s*=/i, 'an id'],
	[/<foreignObject[\s>]/i, 'foreign content'],
	[/<svg[\s>]/i, 'an svg of its own'],
];

/** What a scene holds that it mustn't, each named once, or none. */
export function sceneProblems(scene: string): string[] {
	return REFUSED.filter(([pattern]) => pattern.test(scene)).map(([, problem]) => problem);
}
