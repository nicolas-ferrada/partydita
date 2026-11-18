// The plaza's stunts, as a game names one: a short slapstick motion with its sound, from a closed
// list, for those at its table it names, and for a launch, where to. A game asks for one with its
// end-of-round moment (`StripMoment.stunts`) or on its own as its news comes (`StripCues.stunt`),
// only once the room has made public what it's about. The plaza draws it; the game says it in 2D as
// it does today.
import type { LaunchSpot, StuntName } from '@partydita/core/stunts';

// The list itself is core's, which the plaza reads too; a game reads it from here.
export { LAUNCH_SPOTS, STUNTS, type LaunchSpot, type StuntName } from '@partydita/core/stunts';

/** A stunt a game asks for: which one, for whom at its table by their ids, and for a launch, where. */
export type StripStunt = (
	| { readonly stunt: 'launched'; readonly to: LaunchSpot }
	| { readonly stunt: Exclude<StuntName, 'launched'> }
) & { readonly ids: readonly string[] };
