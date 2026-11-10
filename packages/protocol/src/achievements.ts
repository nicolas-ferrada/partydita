// The achievements the server's API documents, by id, each with the goal its progress counts to, in
// its display order, for screens to draw each by its id. A profile keeps its ids as plain strings,
// since a newer server may send one this app doesn't know.

/** In the API's display order. A profile's progress toward each is capped at its goal. */
export const ACHIEVEMENTS = [
	{ id: 'first_game', goal: 1 },
	{ id: 'faithful', goal: 50 },
	{ id: 'tried_all', goal: 7 },
	{ id: 'detective', goal: 5 },
	{ id: 'chameleon', goal: 3 },
	{ id: 'telepath', goal: 10 },
	{ id: 'perfect', goal: 1 },
	{ id: 'know_it_all', goal: 100 },
	{ id: 'basta', goal: 10 },
	{ id: 'original', goal: 50 },
	{ id: 'natural', goal: 5 },
	{ id: 'house_loses', goal: 10 },
	{ id: 'word_wizard', goal: 10 },
	{ id: 'crystal_clear', goal: 10 },
	{ id: 'zapping_king', goal: 5 },
	{ id: 'marathon', goal: 25 },
	{ id: 'all_rounder', goal: 5 },
	{ id: 'couch_legend', goal: 200 },
	{ id: 'kamikaze', goal: 25 },
	{ id: 'voided', goal: 20 },
	{ id: 'hive_mind', goal: 100 },
	{ id: 'odd_one_out', goal: 25 },
	{ id: 'full_week', goal: 1 },
	{ id: 'steady', goal: 30 },
] as const;

export type AchievementId = (typeof ACHIEVEMENTS)[number]['id'];

/**
 * An achievement's id as a profile gives it, or null for one this app doesn't know, a newer one,
 * to draw generically: never a failure.
 */
export function readAchievementId(id: string): AchievementId | null {
	// Looked up here rather than in a list built beside it, which a build keeps even where no
	// screen reads achievements.
	return ACHIEVEMENTS.some((achievement) => achievement.id === id) ? (id as AchievementId) : null;
}
