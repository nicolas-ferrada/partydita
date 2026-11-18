import { followMoments, type StripMoment } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type ImpostorPhase } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, englishOf, snapshotOf, VIEWS, WORD } from './fixtures';
import { outcomeText, roundMomentBetween, roundStunts, type RoundMoment } from './moment';
import { screenOf } from './screen';
import { en } from './texts/en';

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: ImpostorPhase, change: object = {}) =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;

const resultOf = (outcome: string, round = 2, change: object = {}) => {
	const view = VIEWS.round_result as { result: object };
	return gameIn('round_result', { round, result: { ...view.result, outcome }, ...change });
};

/** The caught impostor, Dani, flung into the fountain, or onto its rim. */
const FLUNG = { stunt: 'launched', ids: [DANI], to: 'fountain' } as const;
const ON_THE_RIM = { stunt: 'launched', ids: [DANI], to: 'rim' } as const;
/** Everyone seated but Dani, who got away. */
const BLOWN_BACK = { stunt: 'blownBack', ids: [ANA, BETO, CARO] } as const;

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('roundMomentBetween', () => {
	it('moves in on the impostor as the round’s result comes, saying how it went', () => {
		const stunts = { caught: FLUNG, caught_guessed: ON_THE_RIM, escaped: BLOWN_BACK };
		for (const outcome of ['caught', 'caught_guessed', 'escaped'] as const)
			expect(roundMomentBetween(gameIn('impostor_guess'), resultOf(outcome))).toEqual({
				round: 2,
				focus: DANI,
				outcome,
				guess: 'pear',
				stunts: [stunts[outcome]],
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

describe('the round’s stunt', () => {
	/** The stunts the result asks for as it comes after the impostor's guess, its view changed. */
	const stuntsOf = (outcome: string, change: object = {}) =>
		roundMomentBetween(gameIn('impostor_guess'), resultOf(outcome, 2, change))?.stunts;
	const resultWith = (outcome: string, more: object = {}) => ({
		result: { word: WORD, impostorId: DANI, outcome, points: {}, ...more },
	});

	it('flings the caught impostor into the fountain, guessing wrong or out of time', () => {
		expect(stuntsOf('caught')).toEqual([FLUNG]);
		expect(stuntsOf('caught', resultWith('caught'))).toEqual([FLUNG]);
	});

	it('lands the impostor on the fountain’s rim when they guessed the word', () => {
		expect(stuntsOf('caught_guessed')).toEqual([ON_THE_RIM]);
	});

	it('blows back everyone else seated when the impostor got away, never the audience’s seat', () => {
		expect(stuntsOf('escaped')).toEqual([BLOWN_BACK]);
		const seatScored = {
			scores: { [ANA]: 1, [BETO]: 2, [CARO]: 0, [DANI]: 2, [AUDIENCE_SEAT]: 1 },
			...resultWith('escaped', { points: { [DANI]: 2, [AUDIENCE_SEAT]: 1 } }),
		};
		expect(stuntsOf('escaped', seatScored)).toEqual([BLOWN_BACK]);
	});

	it('leaves out those who left: only those still seated are blown back', () => {
		expect(stuntsOf('escaped', { players: [ANA, DANI] })).toEqual([
			{ stunt: 'blownBack', ids: [ANA] },
		]);
	});

	it('plays none for an impostor who left, however the round went', () => {
		for (const outcome of ['caught', 'caught_guessed', 'escaped'] as const)
			expect(stuntsOf(outcome, { players: [ANA, BETO, CARO] }), outcome).toEqual([]);
		expect(roundStunts('escaped', DANI, [DANI])).toEqual([]);
	});

	it('plays none before the result names the impostor, nor on a screen that comes in on it', () => {
		for (const phase of ['vote_result', 'impostor_guess', 'game_over', 'role_reveal'] as const)
			expect(roundMomentBetween(gameIn('vote'), gameIn(phase))?.stunts, phase).toBeUndefined();
		expect(roundMomentBetween(null, resultOf('caught'))?.stunts).toBeUndefined();
		expect(roundMomentBetween(resultOf('caught'), resultOf('caught'))?.stunts).toBeUndefined();
	});

	it('plays none for a round cut short', () => {
		for (const reason of ['impostor_left', 'not_enough_players'])
			expect(stuntsOf('aborted', resultWith('aborted', { reason })), reason).toBeUndefined();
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
			{ focus: DANI, title: `${DANI} was it`, detail: 'caught', until: 60_000, stunts: [FLUNG] },
		]);
		expect(held).toEqual([true]);
		// The same phase again, as the room opens again, or its deadline drawn again, asks for none.
		follow(resultOf('caught'), 60_000);
		expect(asked).toHaveLength(1);
		gives.shift()?.();
		await settled();
		expect(held).toEqual([true, false]);
	});

	it('asks for no stunt for an impostor who left', () => {
		const asked: StripMoment[] = [];
		const follow = followMoments(
			roundMomentBetween,
			{ moment: (moment) => (asked.push(moment), Promise.resolve()) },
			({ focus, outcome }: RoundMoment) => ({ title: focus, detail: outcome }),
			() => {},
		);
		follow(gameIn('impostor_guess'), 50_000);
		follow(resultOf('caught', 2, { players: [ANA, BETO, CARO] }), 60_000);
		expect(asked).toEqual([{ focus: DANI, title: DANI, detail: 'caught', until: 60_000 }]);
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
