// The colors of their own that some of the pieces a character wears keep, whatever its accent, and
// which pieces keep only those. It brings no Three.js, so the flat drawing and "Your character"
// take the same ones without the plaza, and no module the entry loads imports it, so it adds
// nothing to the entry.
import type {
	CharacterAccessory,
	CharacterFace,
	CharacterNeck,
	CharacterPattern,
} from '@partydita/protocol';
import { P } from '../kit/palette';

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

/**
 * The pieces drawn only in colors of their own, which show none of the character's accent: every
 * other piece shows it somewhere. The belly is the body's own color, lighter.
 */
export const OWN_COLORED = {
	accessory: ['vueltiao', 'detective', 'santa'],
	face: ['nose', 'mustache'],
	neck: ['medal'],
	pattern: ['belly'],
} as const satisfies {
	readonly accessory: readonly CharacterAccessory[];
	readonly face: readonly CharacterFace[];
	readonly neck: readonly CharacterNeck[];
	readonly pattern: readonly CharacterPattern[];
};
