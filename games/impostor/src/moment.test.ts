import { followMoments, type StripMoment } from '@partydita/game-kit';
import type { ImpostorPhase } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { DANI, englishOf, snapshotOf, VIEWS } from './fixtures';
import { outcomeText, roundMomentBetween, type RoundMoment } from './moment';
import { screenOf } from './screen';
import { en } from './texts/en';

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: ImpostorPhase, change: object = {}) =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;

const resultOf = (outcome: string, round = 2) => {
	const view = VIEWS.round_result as { result: object };
	return gameIn('round_result', { round, result: { ...view.result, outcome } });
};

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('roundMomentBetween', () => {
	it('moves in on the impostor as the round’s result comes, saying how it went', () => {
		for (const outcome of ['caught', 'caught_guessed', 'escaped'] as const)
			expect(roundMomentBetween(gameIn('impostor_guess'), resultOf(outcome))).toEqual({
				round: 2,
				focus: DANI,
				outcome,
				guess: 'pear',
			});
		expect(roundMomentBetween(gameIn('vote_result'), resultOf('escaped'))?.outcome).toBe('escaped');
	});

	it('brings none in any other phase, nor for a round cut short', () => {
		for (const phase of ['vote_result', 'impostor_guess', 'game_over', 'role_reveal'] as const)
			expect(roundMomentBetween(gameIn('vote'), gameIn(phase)), phase).toBeNull();
		expect(roundMomentBetween(gameIn('vote'), resultOf('aborted'))).toBeNull();
	});

	it('brings none on a first screen, nor as the same result comes again', () => {
		expect(roundMomentBetween(null, resultOf('caught'))).toBeNull();
		expect(roundMomentBetween(resultOf('caught'), resultOf('caught'))).toBeNull();
		// The next round's comes after this one's.
		expect(roundMomentBetween(resultOf('caught'), resultOf('escaped', 3))?.round).toBe(3);
	});
});

describe('the round’s moment, followed', () => {
	it('asks for it once, on the impostor, until the phase’s end, and holds the screen meanwhile', async () => {
		const asked: StripMoment[] = [];
		const gives: (() => void)[] = [];
		const held: boolean[] = [];
		const follow = followMoments(
			roundMomentBetween,
			{
				moment: (moment) => {
					asked.push(moment);
					return new Promise<void>((resolve) => gives.push(resolve));
				},
			},
			({ focus, outcome }: RoundMoment) => ({ title: `${focus} was it`, detail: outcome }),
			(on) => void held.push(on),
		);
		follow(gameIn('impostor_guess'), 50_000);
		follow(resultOf('caught'), 60_000);
		expect(asked).toEqual([
			{ focus: DANI, title: `${DANI} was it`, detail: 'caught', until: 60_000 },
		]);
		expect(held).toEqual([true]);
		// The same phase again, as the room opens again, or its deadline drawn again, asks for none.
		follow(resultOf('caught'), 60_000);
		expect(asked).toHaveLength(1);
		gives.shift()?.();
		await settled();
		expect(held).toEqual([true, false]);
	});
});

describe('outcomeText', () => {
	const t = englishOf(en);

	it('says how a round went as the production client does, the wrong pick included', () => {
		expect(outcomeText(t, { outcome: 'escaped' })).toBe(en['round.escaped']);
		expect(outcomeText(t, { outcome: 'caught_guessed' })).toBe(en['round.caughtGuessed']);
		expect(outcomeText(t, { outcome: 'caught' })).toBe(en['round.caught']);
		expect(outcomeText(t, { outcome: 'caught', guess: 'pear' })).toBe(
			'Caught, and they guessed wrong: “pear”',
		);
	});

	it('says why a round was cut short', () => {
		expect(outcomeText(t, { outcome: 'aborted', reason: 'impostor_left' })).toBe(
			en['round.aborted'],
		);
		expect(outcomeText(t, { outcome: 'aborted', reason: 'not_enough_players' })).toBe(
			en['round.abortedFew'],
		);
	});
});
