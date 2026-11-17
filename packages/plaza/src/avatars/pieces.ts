// The colors of their own that some of the head's pieces keep, whatever the character's accent. It
// brings no Three.js, so the flat drawing takes the same ones without the plaza, and no module the
// entry loads imports it, so it adds nothing to the entry.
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
} as const;
