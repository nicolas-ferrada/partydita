import { followMoments, type StripMoment } from '@partydita/game-kit';
import {
	AUDIENCE_SEAT,
	RATE_PHASES,
	type RateGame,
	type RatedBut,
	type RatePhase,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, snapshotOf, translatorOf, VIEWS } from './fixtures';
import { momentWords, roundMomentBetween } from './moment';
import { screenOf } from './screen';
import { en } from './texts/en';
import { es } from './texts/es';

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
function gameIn(phase: RatePhase, change: object = {}): RateGame {
	const { game } = screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } }));
	if (game === null) throw new Error(`The ${phase} view is off the API’s shape`);
	return game;
}

/** A revealed but of the round, by `by`. */
const but = (id: number, by: string, text: string): RatedBut => ({
	id,
	text,
	by,
	target: 5,
	guesses: {},
	average: null,
	miss: null,
	points: {},
	writer: 2,
});

const RATED = [
	but(0, CARO, 'snores like a tractor'),
	but(1, ANA, 'claps when the plane lands'),
	but(2, BETO, 'tips the waiter in coins'),
];

/** Round `round`'s result, its clearest buts `clear`, with its view changed by `view`. */
const resultOf = (clear: readonly number[], view: object = {}, round = 1) =>
	gameIn('round_result', {
		round,
		rated: RATED,
		result: { ...VIEWS.round_result.result, round, clear, missed: null },
		...view,
	});

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const NAMES: Readonly<Record<string, string>> = { [ANA]: 'Ana', [BETO]: 'Beto', [CARO]: 'Caro' };
const nameOf = (id: string): string => NAMES[id] ?? id;

describe('roundMomentBetween', () => {
	it('moves in on the clearest clue’s author as the result comes, with the but', () => {
		expect(roundMomentBetween(gameIn('reveal'), resultOf([0, 1]))).toEqual({
			round: 1,
			focus: CARO,
			text: 'snores like a tractor',
		});
		expect(roundMomentBetween(gameIn('reveal'), resultOf([1, 0]))?.focus).toBe(ANA);
	});

	it('moves in on the first clearest clue whose author is at the table', () => {
		const players = { players: [ANA, BETO, DANI] };
		expect(roundMomentBetween(gameIn('reveal'), resultOf([0, 2, 1], players))).toEqual({
			round: 1,
			focus: BETO,
			text: 'tips the waiter in coins',
		});
	});

	it('skips a clear but the round’s revealed buts don’t hold', () => {
		expect(roundMomentBetween(gameIn('reveal'), resultOf([7, 1]))?.focus).toBe(ANA);
	});

	it('brings none without a clear but, nor where no clear but’s author is at the table', () => {
		const before = gameIn('reveal');
		expect(roundMomentBetween(before, resultOf([]))).toBeNull();
		expect(roundMomentBetween(before, resultOf([0], { players: [ANA, BETO, DANI] }))).toBeNull();
		expect(roundMomentBetween(before, resultOf([7]))).toBeNull();
		// Never on the audience's seat, which no one sits in.
		const audience = {
			players: [ANA, BETO, AUDIENCE_SEAT],
			rated: [but(0, AUDIENCE_SEAT, 'snores like a tractor')],
		};
		expect(roundMomentBetween(before, resultOf([0], audience))).toBeNull();
	});

	it('brings none for a round with no valid buts, which comes straight from the writing', () => {
		expect(
			roundMomentBetween(gameIn('writing'), resultOf([], { rated: [], index: 0, total: 0 })),
		).toBeNull();
	});

	it('brings none in any other phase', () => {
		for (const phase of RATE_PHASES.filter((each) => each !== 'round_result'))
			expect(roundMomentBetween(gameIn('reveal'), gameIn(phase)), phase).toBeNull();
	});

	it('brings none on a first screen, nor as the same result comes again', () => {
		expect(roundMomentBetween(null, resultOf([0]))).toBeNull();
		expect(roundMomentBetween(resultOf([0]), resultOf([0]))).toBeNull();
		expect(roundMomentBetween(resultOf([0]), resultOf([0], { ready: [CARO, BETO] }))).toBeNull();
		// The next round's comes after this one's.
		expect(roundMomentBetween(resultOf([0]), resultOf([1], {}, 2))?.round).toBe(2);
	});
});

describe('the moment’s words', () => {
	const moment = { round: 1, focus: CARO, text: 'snores like a tractor' };

	it('say it’s the clearest clue, over the but and its author, as the production client words them', () => {
		expect(momentWords(translatorOf(en), nameOf, moment)).toEqual({
			title: 'The clearest clue',
			detail: '“snores like a tractor” · Caro',
		});
	});

	it('say it in Spanish too, from the game’s Spanish texts', () => {
		expect(momentWords(translatorOf(es), nameOf, moment)).toEqual({
			title: es['result.clear'],
			detail: '«snores like a tractor» · Caro',
		});
		expect(es['result.clear']).not.toBe(en['result.clear']);
	});
});

describe('the round’s moment, followed', () => {
	it('asks for it once, on the clearest clue’s author, until the phase’s end, and holds the screen meanwhile', async () => {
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
			(moment) => momentWords(translatorOf(en), nameOf, moment),
			(on) => void held.push(on),
		);
		follow(gameIn('reveal'), 50_000);
		follow(resultOf([0]), 60_000);
		expect(asked).toEqual([
			{
				focus: CARO,
				title: 'The clearest clue',
				detail: '“snores like a tractor” · Caro',
				until: 60_000,
			},
		]);
		expect(held).toEqual([true]);
		// The same phase again, as the room opens again, or its deadline drawn again, asks for none.
		follow(resultOf([0], { ready: [CARO] }), 60_000);
		expect(asked).toHaveLength(1);
		gives.shift()?.();
		await settled();
		expect(held).toEqual([true, false]);
	});

	it('asks for none on a screen that comes in on the result', () => {
		const asked: StripMoment[] = [];
		const follow = followMoments(
			roundMomentBetween,
			{
				moment: (moment) => {
					asked.push(moment);
					return Promise.resolve();
				},
			},
			(moment) => momentWords(translatorOf(en), nameOf, moment),
			() => {},
		);
		follow(resultOf([0]), 60_000);
		follow(resultOf([0]), 60_000);
		expect(asked).toEqual([]);
	});
});
