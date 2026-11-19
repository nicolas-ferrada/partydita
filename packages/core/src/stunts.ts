// The plaza's stunts, by name: the closed list a game names one from and the plaza draws, and the
// spots a launch lands on. Here, below both, so that game-kit and the plaza read the same list. A
// subpath of its own (`@partydita/core/stunts`) that imports nothing, rather than core's barrel,
// so that the tools that run under plain Node, as the performance check, can still load it.

/**
 * The stunts, by name: flung to the fountain and back (`launched`); blown back off their pouf, legs
 * up, and climbing back (`blownBack`); a flash, soot on the face, a puff of smoke and their hat
 * knocked up (`scorched`); lifted by a balloon and drifting back down (`floated`); wobbling with
 * stars round their head (`dizzy`); a cream pie in the face (`pie`); alone in a spotlight,
 * shrinking in their seat, while crickets chirp and a tumbleweed rolls past (`crickets`); a
 * volley of tomatoes, as from an audience (`tomatoes`); and a watermelon dropped on their head,
 * half of it left on as a helmet (`watermelon`).
 */
export const STUNTS = [
	'launched',
	'blownBack',
	'scorched',
	'floated',
	'dizzy',
	'pie',
	'crickets',
	'tomatoes',
	'watermelon',
] as const;
export type StuntName = (typeof STUNTS)[number];

/** Where a launch lands: in the fountain's water, or on its rim, on their feet. */
export const LAUNCH_SPOTS = ['fountain', 'rim'] as const;
export type LaunchSpot = (typeof LAUNCH_SPOTS)[number];
