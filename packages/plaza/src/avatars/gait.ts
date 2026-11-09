// How fast the avatars walk, and how quickly their feet go, apart from what draws them: a stroll
// that every screen works out alone places its strollers at the pace the plaza walks them.

/** The player strides out, and so do the room's members, who are players; walkers stroll. */
export const PLAYER_GAIT = { speed: 2.6, cadence: 13 } as const;
export const WALKER_GAIT = { speed: 1.15, cadence: 9 } as const;
