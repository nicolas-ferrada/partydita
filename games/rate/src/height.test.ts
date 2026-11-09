import { RATE_PHASES } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { snapshotOf } from './fixtures';
import { needsHeight } from './height';
import { screenOf } from './screen';

const gameIn = (phase: string, extra: Parameters<typeof snapshotOf>[1] = {}) =>
	screenOf(snapshotOf(phase, extra)).game;

describe('needsHeight', () => {
	it('asks through the writing, each but’s rating and each reveal', () => {
		expect(RATE_PHASES.filter((phase) => needsHeight(gameIn(phase)))).toEqual([
			'writing',
			'rating',
			'reveal',
		]);
	});

	it('asks for one who watches too, whose reveal’s tiles need it as much', () => {
		for (const phase of ['writing', 'rating', 'reveal'])
			expect(needsHeight(gameIn(phase, { watching: true })), phase).toBe(true);
	});

	it('lets go at the round’s result and the game’s end, and where there’s nothing to draw', () => {
		expect(needsHeight(gameIn('round_result'))).toBe(false);
		expect(needsHeight(gameIn('game_over'))).toBe(false);
		expect(needsHeight(gameIn('lobby'))).toBe(false);
		expect(needsHeight(null)).toBe(false);
	});
});
