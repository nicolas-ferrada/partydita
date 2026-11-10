import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, readAchievementId, type AchievementId } from './achievements';

describe('ACHIEVEMENTS', () => {
	it('are the contract’s, each with its goal, in its order', () => {
		expect(ACHIEVEMENTS.map(({ id, goal }) => [id, goal])).toEqual([
			['first_game', 1],
			['faithful', 50],
			['tried_all', 7],
			['detective', 5],
			['chameleon', 3],
			['telepath', 10],
			['perfect', 1],
			['know_it_all', 100],
			['basta', 10],
			['original', 50],
			['natural', 5],
			['house_loses', 10],
			['word_wizard', 10],
			['crystal_clear', 10],
			['zapping_king', 5],
			['marathon', 25],
			['all_rounder', 5],
			['couch_legend', 200],
			['kamikaze', 25],
			['voided', 20],
			['hive_mind', 100],
			['odd_one_out', 25],
			['full_week', 1],
			['steady', 30],
		]);
	});

	it('list each id once', () => {
		const ids = ACHIEVEMENTS.map(({ id }) => id);
		expect(new Set(ids).size).toBe(ids.length);
	});
});

describe('readAchievementId', () => {
	it('reads each achievement’s id', () => {
		for (const { id } of ACHIEVEMENTS) expect(readAchievementId(id)).toBe(id);
		const natural: AchievementId | null = readAchievementId('natural');
		expect(natural).toBe('natural');
	});

	it('reads one this app doesn’t know as unknown, never as a failure', () => {
		for (const id of ['speed_demon', '', 'Natural', 'constructor', 'toString']) {
			expect(readAchievementId(id)).toBeNull();
		}
	});
});
