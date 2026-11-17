// The moods an avatar shows, and how often a look picked by chance shows each. Apart from the rest
// of an avatar's design, which only the plaza needs: the characters' module, which the entry loads,
// picks a mood for an id from here, and so carries no more of it.

export const MOODS = ['happy', 'wow', 'grin', 'sus', 'sing', 'neutral'] as const;
export type Mood = (typeof MOODS)[number];

/** Happy more often than not. */
export const MOODS_PICKED: readonly Mood[] = ['happy', 'happy', 'grin', 'wow', 'sus'];
