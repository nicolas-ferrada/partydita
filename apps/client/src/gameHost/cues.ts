// The cues the strip draws for the game running and each round it plays of another: who points at
// whom and whose turn it is, a round's over the game's, as the plaza takes them.
import type { StripCues } from '@partydita/plaza';

/** Nobody points, and it's nobody's turn. */
export const NO_CUES: StripCues = { pointing: {}, turn: null };

export const sameCues = (a: StripCues, b: StripCues): boolean => {
	if (a.turn !== b.turn) return false;
	const ids = Object.keys(a.pointing);
	return (
		ids.length === Object.keys(b.pointing).length &&
		ids.every((id) => a.pointing[id] === b.pointing[id])
	);
};

/**
 * The cues the strip draws from each game's, the game running first and each round of it over it:
 * who points at whom, as the last to name each one who points says, and the last turn any names.
 */
export function layCues(layers: readonly StripCues[]): StripCues {
	return layers.reduce(
		(under, over) => ({
			pointing: { ...under.pointing, ...over.pointing },
			turn: over.turn ?? under.turn,
		}),
		NO_CUES,
	);
}
