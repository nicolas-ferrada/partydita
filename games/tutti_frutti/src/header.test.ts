import { TICK_UNDER_SECONDS } from '@partydita/game-kit';
import {
	readTuttiFruttiGame,
	TUTTI_FRUTTI_PHASES,
	type TuttiFruttiGame,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { VIEWS, WRITE_ENDS_AT } from './fixtures';
import { enterOf, headerOf, WRITING_URGENT_SECONDS } from './header';

const DEADLINE = 1_234_000;

const gameOf = (phase: string, extra: object = {}): TuttiFruttiGame => {
	const read = readTuttiFruttiGame({
		phase,
		view: { ...(VIEWS as Record<string, object>)[phase], ...extra },
	});
	if (read === null) throw new Error(phase);
	return read;
};

describe('headerOf', () => {
	it('titles each phase by its own text', () => {
		for (const phase of TUTTI_FRUTTI_PHASES) {
			expect(headerOf(gameOf(phase), DEADLINE).title, phase).toBe(`phase.${phase}`);
		}
	});

	it('shows the round once the first one starts, and none while the players write categories', () => {
		expect(headerOf(gameOf('category_write'), DEADLINE).round).toBeNull();
		expect(headerOf(gameOf('category_draw'), DEADLINE).round).toBeNull();
		expect(headerOf(gameOf('writing'), DEADLINE).round).toEqual({ round: 2, total: 3 });
		expect(headerOf(gameOf('game_over'), DEADLINE).round).toEqual({ round: 3, total: 3 });
	});

	it('counts the writing down to when it ends, urgent in its last seconds, and nothing as it closes', () => {
		expect(headerOf(gameOf('writing'), DEADLINE)).toMatchObject({
			deadline: WRITE_ENDS_AT,
			urgentUnder: WRITING_URGENT_SECONDS,
		});
		expect(headerOf(gameOf('closing'), DEADLINE).deadline).toBeNull();
	});

	it('counts every other phase down to its deadline, urgent as every game’s', () => {
		for (const phase of [
			'category_write',
			'category_draw',
			'review',
			'round_result',
			'game_over',
		]) {
			const header = headerOf(gameOf(phase), DEADLINE);
			expect(header.deadline, phase).toBe(DEADLINE);
			expect(header.urgentUnder, phase).toBe(TICK_UNDER_SECONDS);
		}
	});

	it('shows the round’s letter from the writing on, never before nor at the game’s end', () => {
		expect(headerOf(gameOf('category_write'), DEADLINE).letter).toBeNull();
		expect(headerOf(gameOf('category_draw'), DEADLINE).letter).toBeNull();
		for (const phase of ['writing', 'closing', 'review', 'round_result']) {
			expect(headerOf(gameOf(phase), DEADLINE).letter, phase).toBe('M');
		}
		expect(headerOf(gameOf('game_over'), DEADLINE).letter).toBeNull();
	});

	it('shows, in a draw between rounds, the round it draws for and no letter, as the view still holds the last round’s', () => {
		const between = gameOf('category_draw', { round: 1, letter: 'K', categories: [] });
		expect(headerOf(between, DEADLINE)).toMatchObject({
			round: { round: 2, total: 3 },
			letter: null,
			deadline: DEADLINE,
		});
		expect(headerOf(between, DEADLINE, true).round).toBeNull();
	});
});

describe('enterOf', () => {
	it('comes in again as the phase, the round or the category under review changes', () => {
		const keys = TUTTI_FRUTTI_PHASES.filter((phase) => phase !== 'closing').map((phase) =>
			enterOf(gameOf(phase)),
		);
		expect(new Set(keys).size).toBe(keys.length);
		expect(enterOf(gameOf('writing'))).not.toBe(enterOf(gameOf('writing', { round: 3 })));
		expect(enterOf(gameOf('review'))).not.toBe(enterOf(gameOf('review', { reviewIndex: 0 })));
	});

	it('keeps the writing on as someone calls STOP!, rather than come in again', () => {
		expect(enterOf(gameOf('closing'))).toBe(enterOf(gameOf('writing')));
	});

	it('comes in again on the round’s result whatever category the review ended on', () => {
		expect(enterOf(gameOf('round_result'))).toBe(
			enterOf(gameOf('round_result', { reviewIndex: 0 })),
		);
	});
});
