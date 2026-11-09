import type { StripMoment } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type TuttiFruttiPhase } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, snapshotOf, translatorOf, VIEWS } from './fixtures';
import { closedText, followMoments, momentWords, roundMomentBetween } from './moment';
import { screenOf } from './screen';
import { en } from './texts/en';
import { es } from './texts/es';

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: TuttiFruttiPhase, change: object = {}) =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;

/** Round `round`'s result, with its result changed by `change`. */
const resultOf = (change: object = {}, round = 2) => {
	const view = VIEWS.round_result as { result: object };
	return gameIn('round_result', { round, result: { ...view.result, round, ...change } });
};

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const NAMES: Readonly<Record<string, string>> = { [ANA]: 'Ana', [BETO]: 'Beto', [CARO]: 'Caro' };
const nameOf = (id: string): string => NAMES[id] ?? id;

describe('roundMomentBetween', () => {
	it('moves in on the round’s top scorer as the result comes, with how the writing closed', () => {
		expect(roundMomentBetween(gameIn('review'), resultOf())).toEqual({
			round: 2,
			winner: BETO,
			closedBy: 'basta',
			bastaBy: BETO,
		});
		const timeout = { closedBy: 'timeout', bastaBy: null };
		expect(roundMomentBetween(gameIn('closing'), resultOf(timeout))).toEqual({
			round: 2,
			winner: BETO,
			closedBy: 'timeout',
			bastaBy: null,
		});
	});

	it('moves in on the first in the room’s order of those tied at the top', () => {
		const tie = { points: { [DANI]: 20, [CARO]: 20, [BETO]: 5 } };
		expect(roundMomentBetween(gameIn('review'), resultOf(tie))?.winner).toBe(CARO);
	});

	it('brings none after a round nobody at the table won', () => {
		const before = gameIn('review');
		expect(roundMomentBetween(before, resultOf({ points: { [ANA]: 0, [BETO]: 0 } }))).toBeNull();
		expect(roundMomentBetween(before, resultOf({ points: {} }))).toBeNull();
		const audience = { points: { [AUDIENCE_SEAT]: 30, [BETO]: 25 } };
		expect(roundMomentBetween(before, resultOf(audience))).toBeNull();
	});

	it('brings none in any other phase', () => {
		for (const phase of ['writing', 'closing', 'review', 'game_over'] as const)
			expect(roundMomentBetween(gameIn('writing'), gameIn(phase)), phase).toBeNull();
	});

	it('brings none on a first screen, nor as the same result comes again', () => {
		expect(roundMomentBetween(null, resultOf())).toBeNull();
		expect(roundMomentBetween(resultOf(), resultOf())).toBeNull();
		// The next round's comes after this one's.
		expect(roundMomentBetween(resultOf(), resultOf({}, 3))?.round).toBe(3);
	});
});

describe('the moment’s words', () => {
	const moments = {
		basta: { round: 2, winner: BETO, closedBy: 'basta', bastaBy: CARO },
		time: { round: 2, winner: ANA, closedBy: 'timeout', bastaBy: null },
	} as const;

	it('say who won the round, and how the writing closed, as the result does', () => {
		const t = translatorOf(en);
		expect(momentWords(t, nameOf, moments.basta)).toEqual({
			title: 'Beto won the round',
			detail: 'Caro called STOP!',
		});
		expect(momentWords(t, nameOf, moments.time)).toEqual({
			title: 'Ana won the round',
			detail: 'Time ran out',
		});
	});

	it('say it in Spanish too', () => {
		const t = translatorOf(es);
		expect(momentWords(t, nameOf, moments.basta)).toEqual({
			title: '¡Beto ganó la ronda!',
			detail: 'Caro cantó ¡Basta!',
		});
		expect(momentWords(t, nameOf, moments.time).detail).toBe('Se acabó el tiempo');
	});

	it('say the time ran out where a STOP! names nobody', () => {
		const t = translatorOf(en);
		expect(closedText(t, nameOf, { closedBy: 'basta', bastaBy: null })).toBe('Time ran out');
	});
});

describe('followMoments', () => {
	function setUp() {
		const asked: StripMoment[] = [];
		const gives: (() => void)[] = [];
		const held: boolean[] = [];
		const follow = followMoments(
			{
				moment: (moment) => {
					asked.push(moment);
					return new Promise<void>((resolve) => gives.push(resolve));
				},
			},
			({ winner, closedBy }) => ({ title: `${winner} won`, detail: closedBy }),
			(on) => void held.push(on),
		);
		return { asked, gives, held, follow };
	}

	it('asks for the round’s moment once, until the phase’s end, and holds the screen meanwhile', async () => {
		const { asked, gives, held, follow } = setUp();
		follow(gameIn('review'), 50_000);
		follow(resultOf(), 60_000);
		expect(asked).toEqual([{ focus: BETO, title: `${BETO} won`, detail: 'basta', until: 60_000 }]);
		expect(held).toEqual([true]);
		// The same phase again, as the room opens again, or its deadline drawn again, asks for none.
		follow(resultOf(), 60_000);
		expect(asked).toHaveLength(1);
		gives.shift()?.();
		await settled();
		expect(held).toEqual([true, false]);
	});

	it('never plays a round’s moment twice, whatever comes between', () => {
		const { asked, follow } = setUp();
		follow(gameIn('review'), null);
		follow(resultOf(), null);
		follow(null, null);
		follow(gameIn('review'), null);
		follow(resultOf(), null);
		expect(asked).toHaveLength(1);
		follow(gameIn('writing', { round: 3 }), null);
		follow(resultOf({}, 3), null);
		expect(asked).toHaveLength(2);
	});

	it('asks for none on a screen that comes in on the result, nor after a round nobody won', () => {
		const { asked, held, follow } = setUp();
		follow(resultOf(), 60_000);
		follow(gameIn('writing', { round: 3 }), null);
		follow(resultOf({ points: { [BETO]: 0 } }, 3), 60_000);
		expect(asked).toEqual([]);
		expect(held).toEqual([]);
	});

	it('lets go of what it holds only as the latest moment gives the screen back', async () => {
		const { gives, held, follow } = setUp();
		follow(gameIn('review'), null);
		follow(resultOf(), null);
		follow(gameIn('writing', { round: 3 }), null);
		follow(resultOf({}, 3), null);
		gives.shift()?.();
		await settled();
		expect(held).toEqual([true, true]);
		gives.shift()?.();
		await settled();
		expect(held).toEqual([true, true, false]);
	});
});
