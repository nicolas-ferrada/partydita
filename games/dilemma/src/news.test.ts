import { AUDIENCE_SEAT, readDilemmaGame, type DilemmaResult } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, snapshotOf, VIEWS, ZOE } from './fixtures';
import { entered, fareOf, fareOfVote } from './news';
import { screenOf } from './screen';

type Phase = keyof typeof VIEWS;

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: Phase, change: object = {}) => {
	const game = screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;
	if (game === null) throw new Error(`no ${phase}`);
	return game;
};

/** A reveal's result as the screen reads it, as the server sends it changed by `change`. */
function resultOf(change: object): DilemmaResult {
	const game = readDilemmaGame({
		phase: 'reveal',
		view: { ...VIEWS.reveal, result: { ...VIEWS.reveal.result, ...change } },
	});
	if (game?.phase !== 'reveal') throw new Error('not a reveal');
	return game.view.result;
}

describe('entered', () => {
	it('tells a phase that came, another one or the same one of another dilemma', () => {
		expect(entered(gameIn('choose'), gameIn('reveal'))).toBe(true);
		expect(entered(gameIn('reveal'), gameIn('choose', { index: 4 }))).toBe(true);
		expect(entered(gameIn('choose'), gameIn('choose', { index: 4 }))).toBe(true);
		expect(entered(gameIn('choose'), gameIn('game_over'))).toBe(true);
	});

	it('tells nothing came as the same phase of the same dilemma shows again', () => {
		for (const phase of Object.keys(VIEWS) as Phase[])
			expect(entered(gameIn(phase), gameIn(phase)), phase).toBe(false);
		expect(entered(gameIn('choose'), gameIn('choose', { picked: [ANA, BETO, CARO] }))).toBe(false);
	});
});

describe('fareOf', () => {
	it('tells a pick on the side the view says more picked', () => {
		// Ana's and Caro's pizza, the bigger side.
		expect(fareOf(resultOf({}), ANA)).toBe('bigger');
		expect(fareOf(resultOf({}), CARO)).toBe('bigger');
	});

	it('follows the view’s bigger side, whatever the counts would make it', () => {
		expect(fareOf(resultOf({ majority: 1 }), BETO)).toBe('bigger');
		expect(fareOf(resultOf({ majority: null }), ANA)).toBe('neither');
	});

	it('tells a pick alone against two or more, as the points the view gives it say', () => {
		// Beto's tacos, alone against Ana's and Caro's pizza.
		expect(fareOf(resultOf({}), BETO)).toBe('alone');
		const many = { picks: { [ANA]: 0, [BETO]: 1, [CARO]: 0, [DANI]: 0 }, counts: [3, 1] };
		expect(
			fareOf(resultOf({ ...many, points: { [ANA]: 2, [BETO]: 0, [CARO]: 2, [DANI]: 2 } }), BETO),
		).toBe('alone');
	});

	it('counts the audience’s seat among the two or more, as the view counts it', () => {
		const picks = { [ANA]: 0, [BETO]: 1, [CARO]: null, [DANI]: null, [AUDIENCE_SEAT]: 0 };
		const points = { [ANA]: 1, [BETO]: 0, [CARO]: 0, [DANI]: 0, [AUDIENCE_SEAT]: 1 };
		expect(fareOf(resultOf({ picks, points, counts: [2, 1] }), BETO)).toBe('alone');
	});

	it('tells neither for one alone against one, a tie, a smaller side not alone, or no pick', () => {
		const one = {
			picks: { [ANA]: 0, [BETO]: 1, [CARO]: null, [DANI]: null },
			points: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 },
			counts: [1, 1],
			majority: null,
		};
		expect(fareOf(resultOf(one), BETO)).toBe('neither');
		const tie = {
			picks: { [ANA]: 0, [BETO]: 1, [CARO]: 0, [DANI]: 1 },
			points: { [ANA]: 1, [BETO]: 1, [CARO]: 1, [DANI]: 1 },
			counts: [2, 2],
			majority: null,
		};
		expect(fareOf(resultOf(tie), BETO)).toBe('neither');
		const smaller = {
			picks: { [ANA]: 0, [BETO]: 1, [CARO]: 0, [DANI]: 1, [ZOE]: 0 },
			points: { [ANA]: 2, [BETO]: 1, [CARO]: 2, [DANI]: 1, [ZOE]: 2 },
			counts: [3, 2],
		};
		expect(fareOf(resultOf(smaller), BETO)).toBe('neither');
		expect(fareOf(resultOf({}), DANI)).toBe('neither');
		expect(fareOf(resultOf({}), ZOE)).toBe('neither');
	});

	it('tells the only pick of all on the bigger side, as the view says', () => {
		const only = {
			picks: { [ANA]: null, [BETO]: 1, [CARO]: null, [DANI]: null },
			points: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 },
			counts: [0, 1],
			majority: 1,
		};
		expect(fareOf(resultOf(only), BETO)).toBe('bigger');
	});
});

describe('fareOfVote', () => {
	it('tells the vote of someone in the audience on the side the view says more picked', () => {
		expect(fareOfVote(resultOf({}), 0)).toBe('bigger');
		expect(fareOfVote(resultOf({ majority: 1 }), 1)).toBe('bigger');
	});

	it('tells it alone where nobody at the table picked its side, against two or more', () => {
		// Ana and Caro picked pizza, and nobody tacos.
		const pizza = { picks: { [ANA]: 0, [CARO]: 0 }, counts: [2, 0], shares: [100, 0] };
		expect(fareOfVote(resultOf(pizza), 1)).toBe('alone');
		// Against one only, or with Beto on its side, it's neither.
		expect(fareOfVote(resultOf({ ...pizza, counts: [1, 0] }), 1)).toBe('neither');
		expect(fareOfVote(resultOf({}), 1)).toBe('neither');
	});

	it('tells neither with no vote, or on a tie', () => {
		expect(fareOfVote(resultOf({}), null)).toBe('neither');
		expect(fareOfVote(resultOf({ majority: null, counts: [1, 1], shares: [50, 50] }), 0)).toBe(
			'neither',
		);
	});
});
