// The plaza's stunts, as a game names one: a short slapstick motion with its sound, from a closed
// list, for those at its table it names, and for a launch, where to. A game asks for one with its
// end-of-round moment (`StripMoment.stunts`) or on its own as its news comes (`StripCues.stunt`),
// only once the room has made public what it's about. The plaza draws it; the game says it in 2D as
// it does today.

/**
 * The stunts, by name: flung to the fountain and back (`launched`); blown back off their pouf, legs
 * up, and climbing back (`blownBack`); a flash, soot on the face, a puff of smoke and their hat
 * knocked up (`scorched`); lifted by a balloon and drifting back down (`floated`); and wobbling with
 * stars round their head (`dizzy`).
 */
export const STUNTS = ['launched', 'blownBack', 'scorched', 'floated', 'dizzy'] as const;
export type StuntName = (typeof STUNTS)[number];

/** Where a launch lands: in the fountain's water, or on its rim, on their feet. */
export const LAUNCH_SPOTS = ['fountain', 'rim'] as const;
export type LaunchSpot = (typeof LAUNCH_SPOTS)[number];

/** A stunt a game asks for: which one, for whom at its table by their ids, and for a launch, where. */
export type StripStunt = (
	| { readonly stunt: 'launched'; readonly to: LaunchSpot }
	| { readonly stunt: Exclude<StuntName, 'launched'> }
) & { readonly ids: readonly string[] };
