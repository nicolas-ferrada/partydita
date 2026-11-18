// The stunts the plaza draws, by name: the closed list a game names one from, for whom and, for a
// launch, where to. Apart from how each one moves, so that the client reads the names without the
// plaza's code.

/** The stunts, by name. */
export const STUNTS = ['launched', 'blownBack', 'scorched', 'floated', 'dizzy'] as const;
export type StuntName = (typeof STUNTS)[number];

/** Where a launch lands: in the fountain's water, or on its rim, on their feet. */
export const LAUNCH_SPOTS = ['fountain', 'rim'] as const;
export type LaunchSpot = (typeof LAUNCH_SPOTS)[number];

/** What a stunt does, whoever it's for: which one, and for a launch, where to. */
export type StuntMove =
	| { readonly stunt: 'launched'; readonly to: LaunchSpot }
	| { readonly stunt: Exclude<StuntName, 'launched'> };

/** A stunt for those it names, by their ids in the room, as `setCues` names them. */
export type Stunt = StuntMove & { readonly ids: readonly string[] };

const named = <T extends string>(names: readonly T[], value: unknown): value is T =>
	typeof value === 'string' && (names as readonly string[]).includes(value);

/**
 * The move `stunt` asks for, if it names one on the list, and for a launch, a spot on the list too:
 * anything else is nothing the plaza draws.
 */
export function stuntMove(stunt: {
	readonly stunt: unknown;
	readonly to?: unknown;
}): StuntMove | null {
	if (!named(STUNTS, stunt.stunt)) return null;
	if (stunt.stunt !== 'launched') return { stunt: stunt.stunt };
	return named(LAUNCH_SPOTS, stunt.to) ? { stunt: 'launched', to: stunt.to } : null;
}
