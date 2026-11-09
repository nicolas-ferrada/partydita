import { TICK_UNDER_SECONDS } from '@partydita/game-kit';
import { RATE_PHASES, readRateGame, type RateGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { VIEWS, WRITE_ENDS_AT } from './fixtures';
import { enterOf, headerOf, WRITING_URGENT_SECONDS } from './header';

const DEADLINE = 1_234_000;

const gameOf = (phase: string, extra: object = {}): RateGame => {
	const read = readRateGame({
		phase,
		view: { ...(VIEWS as Record<string, object>)[phase], ...extra },
	});
	if (read === null) throw new Error(phase);
	return read;
};

describe('headerOf', () => {
	it('titles each phase by its own text, with the round', () => {
		for (const phase of RATE_PHASES) {
			const header = headerOf(gameOf(phase), DEADLINE);
			expect(header.title, phase).toBe(`phase.${phase}`);
			expect(header.round, phase).toEqual({
				round: phase === 'game_over' ? 2 : 1,
				total: 2,
			});
		}
	});

	it('counts the writing down to when it runs out, urgent in its last seconds', () => {
		expect(headerOf(gameOf('writing'), DEADLINE)).toMatchObject({
			deadline: WRITE_ENDS_AT,
			urgentUnder: WRITING_URGENT_SECONDS,
		});
	});

	it('counts every other phase down to its deadline, urgent as every game’s', () => {
		for (const phase of RATE_PHASES.filter((each) => each !== 'writing')) {
			const header = headerOf(gameOf(phase), DEADLINE);
			expect(header.deadline, phase).toBe(DEADLINE);
			expect(header.urgentUnder, phase).toBe(TICK_UNDER_SECONDS);
		}
		expect(headerOf(gameOf('rating'), null).deadline).toBeNull();
	});
});

describe('enterOf', () => {
	it('comes in again as the phase, the round or the but on screen changes', () => {
		const keys = RATE_PHASES.map((phase) => enterOf(gameOf(phase)));
		expect(new Set(keys).size).toBe(keys.length);
		expect(enterOf(gameOf('writing'))).not.toBe(enterOf(gameOf('writing', { round: 2 })));
		const next = { index: 2, current: { id: 2, text: 'hums in elevators' } };
		expect(enterOf(gameOf('rating'))).not.toBe(enterOf(gameOf('rating', next)));
	});

	it('keeps each but’s rating on as who guessed it changes', () => {
		expect(enterOf(gameOf('rating', { raters: [], guessed: 0 }))).toBe(enterOf(gameOf('rating')));
	});
});
