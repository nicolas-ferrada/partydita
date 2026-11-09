import { describe, expect, it } from 'vitest';
import {
	DILEMMA_CATEGORIES,
	DILEMMA_PHASES,
	readDilemmaGame,
	type DilemmaPhase,
	type DilemmaSide,
} from './dilemmaView';
import { AUDIENCE_SEAT } from './games';
import { ProtocolError } from './parse';

const a = 'player-a';
const b = 'player-b';
const c = 'player-c';
const d = 'player-d';

const dilemma = {
	cat: 'games',
	catName: 'Video games',
	options: ['Have fast travel everywhere', 'Have infinite inventory space'],
};

/** The contract's example: the 4th dilemma of 10, open, with two of four players picked. */
const choose = {
	index: 3,
	total: 10,
	players: [a, b, c, d],
	scores: { [a]: 5, [b]: 3, [c]: 6, [d]: 4 },
	dilemma,
	closesAt: 1794009627000,
	picked: [a, c],
	result: null,
	history: null,
	winners: [],
	endReason: null,
	options: { pickSec: 15 },
};

/** The contract's example of the same dilemma's reveal: player-b picked the second option, and player-d none. */
const result = {
	picks: { [a]: 0, [b]: 1, [c]: 0, [d]: null },
	points: { [a]: 1, [b]: 0, [c]: 1, [d]: 0 },
	counts: [2, 1],
	shares: [67, 33],
	majority: 0,
};

const reveal = {
	...choose,
	scores: { [a]: 6, [b]: 3, [c]: 7, [d]: 4 },
	picked: [a, c, b],
	result,
};

/** A dilemma as the podium lists it, with how many picked each option. */
const past = { ...dilemma, counts: [2, 1] };

/** The podium after the last dilemma's reveal. */
const gameOver = {
	...reveal,
	index: 9,
	history: Array.from({ length: 10 }, () => past),
	winners: [c],
	endReason: 'completed',
};

/**
 * The podium of a game that stopped mid-dilemma, as players left: that dilemma is never revealed,
 * so there's no result, and only the revealed ones are listed.
 */
const stopped = {
	...choose,
	players: [a, b],
	history: [past, past, past],
	winners: [c],
	endReason: 'not_enough_players',
};

/** Each phase: views as the server sends them, and views that are off-shape for it. */
const PHASES: { readonly [Phase in DilemmaPhase]: { good: object[]; offShape: object[] } } = {
	choose: {
		good: [
			choose,
			{ ...choose, picked: [] },
			{ ...choose, players: [a, b, c, AUDIENCE_SEAT], picked: [AUDIENCE_SEAT, b] },
			{ ...choose, index: 0, scores: {} },
			{ ...choose, dilemma: { ...dilemma, cat: 'cooking', catName: 'Cocina' } },
		],
		offShape: [
			{ ...choose, dilemma: null },
			{ ...choose, dilemma: { ...dilemma, options: ['Fast travel'] } },
			{ ...choose, dilemma: { ...dilemma, options: [...dilemma.options, 'Neither'] } },
			{ ...choose, dilemma: { ...dilemma, options: [] } },
			{ ...choose, dilemma: { ...dilemma, options: [1, 2] } },
			{ ...choose, dilemma: { ...dilemma, options: 'Fast travel' } },
			{ ...choose, dilemma: { ...dilemma, cat: undefined } },
			{ ...choose, dilemma: { ...dilemma, catName: null } },
			{ ...choose, index: '3' },
			{ ...choose, total: null },
			{ ...choose, closesAt: '1794009627000' },
			{ ...choose, picked: null },
			{ ...choose, players: [a, 2] },
			{ ...choose, scores: [] },
			{ ...choose, winners: null },
			{ ...choose, endReason: 'host_ended' },
			{ ...choose, options: { pickSec: '15' } },
			{ ...choose, options: {} },
			{ ...choose, result: { ...result, counts: [2] } },
		],
	},
	reveal: {
		good: [
			reveal,
			{ ...reveal, result: { ...result, majority: 1, shares: [33, 67], counts: [1, 2] } },
			{
				...reveal,
				result: {
					picks: { [a]: 0, [b]: 1 },
					points: {},
					counts: [1, 1],
					shares: [50, 50],
					majority: null,
				},
			},
			{
				...reveal,
				result: {
					picks: { [a]: null },
					points: { [a]: 0 },
					counts: [0, 0],
					shares: [0, 0],
					majority: null,
				},
			},
			{
				...reveal,
				players: [a, b, c, AUDIENCE_SEAT],
				result: {
					...result,
					picks: { [a]: 0, [b]: 1, [c]: 0, [AUDIENCE_SEAT]: 0 },
					counts: [3, 1],
					shares: [75, 25],
				},
			},
		],
		offShape: [
			{ ...reveal, result: null },
			{ ...reveal, dilemma: null },
			{ ...reveal, result: { ...result, counts: [2] } },
			{ ...reveal, result: { ...result, counts: [2, 1, 0] } },
			{ ...reveal, result: { ...result, counts: ['2', '1'] } },
			{ ...reveal, result: { ...result, counts: { 0: 2, 1: 1 } } },
			{ ...reveal, result: { ...result, shares: [67] } },
			{ ...reveal, result: { ...result, shares: [67, 33, 0] } },
			{ ...reveal, result: { ...result, shares: null } },
			{ ...reveal, result: { ...result, shares: undefined } },
			{ ...reveal, result: { ...result, majority: 2 } },
			{ ...reveal, result: { ...result, majority: -1 } },
			{ ...reveal, result: { ...result, majority: 0.5 } },
			{ ...reveal, result: { ...result, majority: '0' } },
			{ ...reveal, result: { ...result, majority: false } },
			{ ...reveal, result: { ...result, majority: undefined } },
			{ ...reveal, result: { ...result, picks: { [a]: 2 } } },
			{ ...reveal, result: { ...result, picks: { [a]: '0' } } },
			{ ...reveal, result: { ...result, picks: [0, 1] } },
			{ ...reveal, result: { ...result, points: { [a]: null } } },
			{ ...reveal, result: { picks: result.picks, points: result.points, counts: result.counts } },
		],
	},
	game_over: {
		good: [
			gameOver,
			stopped,
			{ ...gameOver, winners: [a, AUDIENCE_SEAT] },
			{ ...gameOver, winners: [] },
			{ ...stopped, history: [] },
			{ ...stopped, dilemma: null },
			{ ...gameOver, history: [{ ...past, cat: 'cooking', catName: 'Cocina' }] },
		],
		offShape: [
			{ ...gameOver, endReason: null },
			{ ...gameOver, endReason: 'host_ended' },
			{ ...gameOver, history: null },
			{ ...gameOver, history: [{ ...past, counts: [2] }] },
			{ ...gameOver, history: [{ ...past, counts: [2, 1, 1] }] },
			{ ...gameOver, history: [{ ...past, counts: undefined }] },
			{ ...gameOver, history: [{ ...past, options: ['Fast travel'] }] },
			{ ...gameOver, history: [{ ...past, catName: undefined }] },
			{ ...gameOver, result: { ...result, shares: [100] } },
			{ ...gameOver, result: { ...result, majority: 3 } },
			{ ...gameOver, winners: null },
		],
	},
};

describe('readDilemmaGame', () => {
	it('reads the public view in each phase', () => {
		for (const phase of DILEMMA_PHASES) {
			for (const view of PHASES[phase].good) {
				expect(readDilemmaGame({ phase, view }), phase).toEqual({ phase, view });
			}
		}
	});

	it('refuses a view that is off-shape for its phase', () => {
		for (const phase of DILEMMA_PHASES) {
			for (const view of PHASES[phase].offShape) {
				expect(() => readDilemmaGame({ phase, view }), `${phase}: ${JSON.stringify(view)}`).toThrow(
					ProtocolError,
				);
			}
		}
	});

	it('refuses what isn’t a view at all, in any phase', () => {
		for (const phase of DILEMMA_PHASES) {
			for (const view of [null, undefined, [], 'choose', { ...reveal, options: undefined }]) {
				expect(() => readDilemmaGame({ phase, view }), phase).toThrow(ProtocolError);
			}
		}
	});

	it('says where a view is off-shape, never what it held', () => {
		expect(() => readDilemmaGame({ phase: 'choose', view: { ...choose, dilemma: null } })).toThrow(
			'game.view.dilemma: expected the dilemma, in choose',
		);
		expect(() =>
			readDilemmaGame({
				phase: 'choose',
				view: { ...choose, dilemma: { ...dilemma, options: ['Fast travel'] } },
			}),
		).toThrow(/^game\.view\.dilemma\.options: expected two values$/);
		expect(() =>
			readDilemmaGame({ phase: 'reveal', view: { ...reveal, result: { ...result, majority: 2 } } }),
		).toThrow(/^game\.view\.result\.majority: expected 0 or 1$/);
		expect(() =>
			readDilemmaGame({
				phase: 'reveal',
				view: { ...reveal, result: { ...result, shares: [1, '2'] } },
			}),
		).toThrow(/^game\.view\.result\.shares\[1\]: expected a number$/);
		expect(() =>
			readDilemmaGame({
				phase: 'game_over',
				view: { ...gameOver, history: [past, { ...past, counts: [2] }] },
			}),
		).toThrow(/^game\.view\.history\[1\]\.counts: expected two values$/);
	});

	it('narrows the view by its phase', () => {
		const open = readDilemmaGame({ phase: 'choose', view: choose });
		if (open?.phase !== 'choose') throw new Error('a choose view should read as one');
		const options: readonly [string, string] = open.view.dilemma.options;
		expect(options[1]).toBe('Have infinite inventory space');

		const revealed = readDilemmaGame({ phase: 'reveal', view: reveal });
		if (revealed?.phase !== 'reveal') throw new Error('a reveal view should read as one');
		const shares: readonly [number, number] = revealed.view.result.shares;
		const majority: DilemmaSide | null = revealed.view.result.majority;
		expect(shares).toEqual([67, 33]);
		expect(majority === null ? null : revealed.view.dilemma.options[majority]).toBe(
			'Have fast travel everywhere',
		);
		expect(revealed.view.result.picks[d]).toBeNull();

		const over = readDilemmaGame({ phase: 'game_over', view: stopped });
		if (over?.phase !== 'game_over') throw new Error('a game_over view should read as one');
		expect(over.view.endReason).toBe('not_enough_players');
		expect(over.view.history).toHaveLength(3);
		expect(over.view.result).toBeNull();
		const counts: readonly [number, number] = over.view.history[0]!.counts;
		expect(counts).toEqual([2, 1]);
	});

	it('leaves out fields it doesn’t know', () => {
		const game = readDilemmaGame({
			phase: 'reveal',
			view: {
				...reveal,
				mood: 'tense',
				dilemma: { ...dilemma, image: 'map.png' },
				result: { ...result, streak: 2 },
			},
		});
		expect(game?.view).toEqual(reveal);
	});

	it('reads a phase this app doesn’t know as unknown, never as a failure', () => {
		for (const phase of ['vote', 'question', '', 'constructor', 'toString']) {
			expect(readDilemmaGame({ phase, view: { anything: true } })).toBeNull();
		}
	});
});

describe('Dilemma’s categories', () => {
	it('are the contract’s ids, in its order', () => {
		expect(DILEMMA_CATEGORIES).toEqual([
			'games',
			'fiction',
			'internet',
			'moral',
			'spot',
			'brands',
			'powers',
			'food',
			'life',
			'absurd',
		]);
	});
});
