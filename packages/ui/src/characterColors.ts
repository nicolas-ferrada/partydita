// The colors of the characters players choose: each body's and accent's, and those of their own
// that some pieces keep, whatever the accent. The plaza draws its 3D characters in them, and the flat
// drawing, which the games draw too, its own, so they live under both. Plain data that brings no
// Three.js: a screen without the plaza draws the same choices in the same colors.
import type { CharacterAccent, CharacterBody } from '@partydita/protocol';
import { P } from './plazaPalette';

/** Each body's color. */
export const BODY_COLORS: Readonly<Record<CharacterBody, string>> = {
	pink: P.pink,
	orange: P.orange,
	yellow: P.yellow,
	mint: P.mint,
	sky: P.sky,
	lilac: P.lilac,
	coral: '#FF6B6B',
	blue: '#3A86FF',
	lime: '#9BE15D',
	teal: '#2EC4B6',
};

/** Each accent's color, from which the other colors of every piece that takes it derive. */
export const ACCENT_COLORS: Readonly<Record<CharacterAccent, string>> = {
	pink: P.pink,
	yellow: P.yellow,
	mint: P.mint,
	sky: P.sky,
	orange: P.orange,
	lilac: P.lilac,
	white: '#FFFFFF',
	dark: P.dark,
	gold: '#E8B84A',
};

/** The colors of their own that some of the pieces a character wears keep, whatever its accent. */
export const PIECE_COLORS = {
	/** Inside a cat's ears. */
	catEar: '#FF9AC6',
	/** The vueltiao's woven cane, which its black weave stripes. */
	cane: '#F4E7C5',
	/** The detective's tweed: its lines, peaks and knot are darker shades of it. */
	tweed: '#B58A5C',
	/** The wizard's hat, a night's violet. */
	wizard: '#3B2A7A',
	/** The holiday hat's red, under its white trim and pompom. */
	holiday: P.red,
	/** A clown's nose. */
	nose: P.red,
	/** The mustache's brown. */
	mustache: '#5A3A2A',
	/** The mask's dark, round eye holes, with the accent's dots at its temples. */
	mask: P.dark,
	/** The poncho's two stripes, over the accent's cloth: the upper one, then the lower. */
	ponchoStripes: [P.yellow, P.red],
	/** The medal's gold, the star on it a deeper gold, and its ribbon. */
	medal: P.yellow,
	medalStar: '#E8A93A',
	ribbon: P.sky,
} as const;
