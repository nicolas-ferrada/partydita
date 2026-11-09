// 21's suits as the production client draws them: each a shape on a square one unit across, never a
// font's symbol, which would be downloaded and which Discord's policy keeps out. Hearts and diamonds
// are red, spades and clubs ink.
import type { PaletteColor } from '@partydita/game-kit/palette';
import type { TwentyOneSuit } from '@partydita/protocol';

/** Each suit's path, on a square one unit across, from its top left. */
export const SUIT_SHAPES: { readonly [Suit in TwentyOneSuit]: string } = {
	S: 'M.5 .03C.35 .25 .05 .4 .05 .62C.05 .85 .35 .88 .47 .72L.38 .97L.62 .97L.53 .72C.65 .88 .95 .85 .95 .62C.95 .4 .65 .25 .5 .03Z',
	H: 'M.5 .3C.5 .05 .05 .05 .05 .35C.05 .6 .35 .75 .5 .95C.65 .75 .95 .6 .95 .35C.95 .05 .5 .05 .5 .3Z',
	D: 'M.5 .02L.88 .5L.5 .98L.12 .5Z',
	// Three leaves, circles of radius .21 around (.5, .28), (.27, .58) and (.73, .58), each two half
	// turns from its left, and the stem. All four turn the same way, so that where they cross they
	// fill as one.
	C:
		'M.29 .28a.21 .21 0 1 0 .42 0a.21 .21 0 1 0-.42 0Z' +
		'M.06 .58a.21 .21 0 1 0 .42 0a.21 .21 0 1 0-.42 0Z' +
		'M.52 .58a.21 .21 0 1 0 .42 0a.21 .21 0 1 0-.42 0Z' +
		'M.5 .5L.38 .97L.62 .97Z',
};

/** A suit's color, from the palette: red for hearts and diamonds, ink for spades and clubs. */
export function suitColor(suit: TwentyOneSuit): Extract<PaletteColor, 'red' | 'ink'> {
	return suit === 'H' || suit === 'D' ? 'red' : 'ink';
}
