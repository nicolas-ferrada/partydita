// The colors of their own that some of the pieces a character wears keep, whatever its accent (ui's,
// which the flat drawing reads too), and which pieces keep only those. It brings no Three.js, so
// "Your character" takes the same ones without the plaza, and no module the entry loads imports it,
// so it adds nothing to the entry.
import type {
	CharacterAccessory,
	CharacterFace,
	CharacterNeck,
	CharacterPattern,
} from '@partydita/protocol';

export { PIECE_COLORS } from '@partydita/ui/characterColors';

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
