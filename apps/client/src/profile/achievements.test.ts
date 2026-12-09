// Which achievements a screen lists, and in which groups, as the production client groups them: the
// whole pack's first, each game's in the registry's order, the Daily Trivia's, then those this app
// doesn't know, as they came; a card's list, every documented one once, done or not, then the
// unknown ones it names; the count; and how far along one shows.
import { ACHIEVEMENTS, GAME_IDS, type Achievement, type GameId } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ALL_GAMES, listedGames } from '../gameHost/registry';
import {
	ACHIEVEMENT_GROUPS,
	achievementCount,
	cardAchievements,
	groupAchievements,
	progressOf,
	type AchievementGroup,
	type ShownAchievement,
} from './achievements';

/** The registry's games, in its order. */
const REGISTRY = listedGames(ALL_GAMES).map(({ id }) => id);

/** Every achievement, as the player's own profile gives them: in the API's order, some done. */
const PROFILE: readonly Achievement[] = ACHIEVEMENTS.map(({ id, goal }, index) => ({
	id,
	done: index % 3 === 0,
	progress: index % 3 === 0 ? goal : 0,
	goal,
}));

/** Each group's achievements, by id. */
const idsOf = <Shown extends ShownAchievement>(groups: readonly AchievementGroup<Shown>[]) =>
	groups.map(({ group, achievements }) => [group, achievements.map(({ id }) => id)]);

describe('the achievements’ groups', () => {
	it('put every documented achievement in one, as data', () => {
		expect(Object.keys(ACHIEVEMENT_GROUPS).sort()).toEqual(ACHIEVEMENTS.map(({ id }) => id).sort());
	});

	it('come as the production client’s: the whole pack, each game in the registry’s order, then the Daily Trivia', () => {
		expect(REGISTRY).toEqual(GAME_IDS);
		expect(idsOf(groupAchievements(PROFILE, REGISTRY))).toEqual([
			['pack', ['first_game', 'faithful', 'couch_legend', 'tried_all', 'all_rounder']],
			['shuffle', ['zapping_king', 'marathon']],
			['impostor', ['detective', 'chameleon']],
			['tutti_frutti', ['basta', 'original', 'voided']],
			['rate', ['telepath', 'crystal_clear']],
			['dilemma', ['hive_mind', 'odd_one_out']],
			['hidden_word', ['word_wizard']],
			['quiz', ['perfect', 'know_it_all']],
			['twenty_one', ['natural', 'house_loses', 'kamikaze']],
			['daily', ['full_week', 'steady']],
		]);
	});

	it('hold each achievement as it was given', () => {
		const groups = groupAchievements(PROFILE, REGISTRY);
		const shown = groups.flatMap(({ achievements }) => achievements);
		expect(shown).toHaveLength(PROFILE.length);
		for (const achievement of PROFILE) expect(shown).toContain(achievement);
	});

	it('follow the registry’s order of the games, whatever it is, the whole pack first and the Daily Trivia last', () => {
		const reversed = [...REGISTRY].reverse();
		expect(groupAchievements(PROFILE, reversed).map(({ group }) => group)).toEqual([
			'pack',
			'twenty_one',
			'quiz',
			'hidden_word',
			'dilemma',
			'rate',
			'tutti_frutti',
			'impostor',
			'shuffle',
			'daily',
		]);
	});

	it('put a game the registry doesn’t list after those it does, in the table’s order', () => {
		const some: readonly GameId[] = ['quiz', 'impostor'];
		expect(groupAchievements(PROFILE, some).map(({ group }) => group)).toEqual([
			'pack',
			'quiz',
			'impostor',
			'shuffle',
			'tutti_frutti',
			'rate',
			'dilemma',
			'hidden_word',
			'twenty_one',
			'daily',
		]);
	});

	it('put those this app doesn’t know last, in a group of their own, in the order they came', () => {
		const list: ShownAchievement[] = [
			{ id: 'newer_one', done: true },
			{ id: 'steady', done: false },
			{ id: 'detective', done: true },
			{ id: 'another_one', done: false },
		];
		expect(idsOf(groupAchievements(list, REGISTRY))).toEqual([
			['impostor', ['detective']],
			['daily', ['steady']],
			[null, ['newer_one', 'another_one']],
		]);
	});

	it('show only those with an achievement in the list, and none for an empty one', () => {
		expect(idsOf(groupAchievements([{ id: 'word_wizard', done: false }], REGISTRY))).toEqual([
			['hidden_word', ['word_wizard']],
		]);
		expect(groupAchievements([], REGISTRY)).toEqual([]);
	});
});

describe('a card’s achievements', () => {
	it('are every documented achievement once, in the API’s order, done where the card names it, with no progress', () => {
		const list = cardAchievements(['detective', 'first_game']);
		expect(list).toEqual(
			ACHIEVEMENTS.map(({ id }) => ({ id, done: id === 'detective' || id === 'first_game' })),
		);
	});

	it('add each one the card names that this app doesn’t know, once, last, in the order named', () => {
		const list = cardAchievements(['newer_one', 'steady', 'another_one', 'newer_one']);
		expect(list.slice(0, ACHIEVEMENTS.length).map(({ id }) => id)).toEqual(
			ACHIEVEMENTS.map(({ id }) => id),
		);
		expect(list.slice(ACHIEVEMENTS.length)).toEqual([
			{ id: 'newer_one', done: true },
			{ id: 'another_one', done: true },
		]);
		expect(list.filter(({ done }) => done).map(({ id }) => id)).toEqual([
			'steady',
			'newer_one',
			'another_one',
		]);
	});

	it('group as the profile’s, an unknown one last', () => {
		const groups = groupAchievements(cardAchievements(['newer_one']), REGISTRY);
		expect(groups.map(({ group }) => group)).toEqual([
			...groupAchievements(PROFILE, REGISTRY).map(({ group }) => group),
			null,
		]);
		expect(groups.at(-1)?.achievements).toEqual([{ id: 'newer_one', done: true }]);
	});
});

describe('the count', () => {
	it('is of those done, of every one in the list given', () => {
		expect(achievementCount(PROFILE)).toEqual({
			done: PROFILE.filter(({ done }) => done).length,
			total: ACHIEVEMENTS.length,
		});
		expect(achievementCount(cardAchievements(['detective', 'newer_one']))).toEqual({
			done: 2,
			total: ACHIEVEMENTS.length + 1,
		});
		expect(achievementCount([])).toEqual({ done: 0, total: 0 });
	});
});

describe('how far along one shows', () => {
	it('is its progress of its goal while it isn’t done, where its goal is more than once', () => {
		expect(progressOf({ id: 'faithful', done: false, progress: 3, goal: 50 })).toEqual({
			progress: 3,
			goal: 50,
		});
		expect(progressOf({ id: 'faithful', done: false, progress: 0, goal: 50 })).toEqual({
			progress: 0,
			goal: 50,
		});
	});

	it('is nothing once it’s done, for a goal of once, or where no progress is given, as on a card', () => {
		expect(progressOf({ id: 'faithful', done: true, progress: 50, goal: 50 })).toBeNull();
		expect(progressOf({ id: 'first_game', done: false, progress: 0, goal: 1 })).toBeNull();
		expect(progressOf({ id: 'faithful', done: false })).toBeNull();
	});
});
