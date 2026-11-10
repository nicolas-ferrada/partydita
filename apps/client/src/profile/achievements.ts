// Which achievements a screen lists, and in which groups, as the production client groups them: the
// whole pack's first, then each game's, in the registry's order, then the Daily Trivia's, and last
// those this app doesn't know, in the order they came. Each documented achievement's group is data,
// one line each, in the order it shows within its group, which is the production client's rather
// than the API's.
import {
	ACHIEVEMENTS,
	readAchievementId,
	type AchievementId,
	type GameId,
} from '@partydita/protocol';

/** Where an achievement shows: the whole pack's group, a game's, or the Daily Trivia's. */
export type AchievementGroupId = 'pack' | GameId | 'daily';

export const ACHIEVEMENT_GROUPS: { readonly [Id in AchievementId]: AchievementGroupId } = {
	first_game: 'pack',
	faithful: 'pack',
	couch_legend: 'pack',
	tried_all: 'pack',
	all_rounder: 'pack',
	zapping_king: 'shuffle',
	marathon: 'shuffle',
	detective: 'impostor',
	chameleon: 'impostor',
	basta: 'tutti_frutti',
	original: 'tutti_frutti',
	voided: 'tutti_frutti',
	telepath: 'rate',
	crystal_clear: 'rate',
	hive_mind: 'dilemma',
	odd_one_out: 'dilemma',
	word_wizard: 'hidden_word',
	perfect: 'quiz',
	know_it_all: 'quiz',
	natural: 'twenty_one',
	house_loses: 'twenty_one',
	kamikaze: 'twenty_one',
	full_week: 'daily',
	steady: 'daily',
};

/** An achievement as a screen shows it: done or not, and how far along, where that's given. */
export interface ShownAchievement {
	/** Its id, which may be one this app doesn't know. */
	readonly id: string;
	readonly done: boolean;
	/** How far along it is, of `goal`, given on the player's own profile alone. */
	readonly progress?: number;
	readonly goal?: number;
}

/** One group of achievements, under its heading. */
export interface AchievementGroup<Shown extends ShownAchievement> {
	/** Whose group it is, or null for those this app doesn't know. */
	readonly group: AchievementGroupId | null;
	readonly achievements: readonly Shown[];
}

const DOCUMENTED = Object.keys(ACHIEVEMENT_GROUPS) as AchievementId[];

/** The games with a group, in the table's order. */
const GAME_GROUPS = [...new Set(Object.values(ACHIEVEMENT_GROUPS))].filter(
	(group): group is GameId => group !== 'pack' && group !== 'daily',
);

/**
 * `achievements` by group: the whole pack's, then each game's in `games`' order, the registry's,
 * then the Daily Trivia's, then those this app doesn't know, as they came. A game's group the
 * registry doesn't list comes after those it does. Only groups with an achievement in the list show.
 */
export function groupAchievements<Shown extends ShownAchievement>(
	achievements: readonly Shown[],
	games: readonly GameId[],
): AchievementGroup<Shown>[] {
	const byId = new Map(achievements.map((achievement) => [achievement.id, achievement]));
	const order: readonly AchievementGroupId[] = [
		'pack',
		...games.filter((game) => GAME_GROUPS.includes(game)),
		...GAME_GROUPS.filter((game) => !games.includes(game)),
		'daily',
	];
	const groups = order.flatMap((group) => {
		const shown = DOCUMENTED.filter((id) => ACHIEVEMENT_GROUPS[id] === group).flatMap((id) => {
			const achievement = byId.get(id);
			return achievement ? [achievement] : [];
		});
		return shown.length > 0 ? [{ group, achievements: shown }] : [];
	});
	const unknown = achievements.filter((achievement) => readAchievementId(achievement.id) === null);
	return unknown.length > 0 ? [...groups, { group: null, achievements: unknown }] : groups;
}

/**
 * A card's achievements, from the ids of those the player has: every documented one, done where
 * the card names it, then each one it names that this app doesn't know, once, as it names them.
 * Never with progress, which is the player's own.
 */
export function cardAchievements(ids: readonly string[]): ShownAchievement[] {
	const has = new Set(ids);
	const unknown = [...has].filter((id) => readAchievementId(id) === null);
	return [
		...ACHIEVEMENTS.map(({ id }) => ({ id, done: has.has(id) })),
		...unknown.map((id) => ({ id, done: true })),
	];
}

/** How many of `achievements` are done, of how many, as the list's heading counts them. */
export function achievementCount(achievements: readonly ShownAchievement[]): {
	readonly done: number;
	readonly total: number;
} {
	return {
		done: achievements.filter((achievement) => achievement.done).length,
		total: achievements.length,
	};
}

/**
 * How far along an achievement shows, "3/10": while it isn't done and its goal is more than once,
 * where its progress is given. Null otherwise.
 */
export function progressOf(
	achievement: ShownAchievement,
): { readonly progress: number; readonly goal: number } | null {
	const { done, progress, goal } = achievement;
	return !done && progress !== undefined && goal !== undefined && goal > 1
		? { progress, goal }
		: null;
}
