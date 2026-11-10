// How a player progresses, as the server's API documents it for screens to show: the ranks by
// level, the founders' level, and when a game with bots is practice. The server sends every level,
// XP and founder, and decides what counts: nothing here works one out.

/**
 * The ranks, from the lowest, each from its first level: one every 5 levels, the last covering
 * every level past its first.
 */
export const RANKS = [
	{ rank: 'bronze', from: 1 },
	{ rank: 'silver', from: 5 },
	{ rank: 'gold', from: 10 },
	{ rank: 'platinum', from: 15 },
	{ rank: 'diamond', from: 20 },
] as const;

export type Rank = (typeof RANKS)[number]['rank'];

/** The rank a level is in. One under the first rank's first level counts in the first rank. */
export function rankOf(level: number): Rank {
	let rank: Rank = RANKS[0].rank;
	for (const { rank: next, from } of RANKS) if (level >= from) rank = next;
	return rank;
}

/**
 * The level that makes a player a founder for good, reached while the server still makes them
 * (`foundersOpen`).
 */
export const FOUNDERS_LEVEL = 5;

/**
 * A game with bots counts toward profiles only when at least this many people finish it. With
 * fewer, it's practice: it gives no XP or progress.
 */
export const PEOPLE_TO_COUNT_WITH_BOTS = 2;

/**
 * Whether a game would be practice, from how many people and how many bots play it, so that a
 * screen can warn of it before it starts. The server decides what counted.
 */
export function isPractice(players: { readonly people: number; readonly bots: number }): boolean {
	return players.bots > 0 && players.people < PEOPLE_TO_COUNT_WITH_BOTS;
}
