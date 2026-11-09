import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { ProtocolError } from './parse';
import type { TwentyOneCard } from './twentyOneCards';
import {
	readTwentyOneGame,
	TWENTY_ONE_OUTCOMES,
	TWENTY_ONE_PHASES,
	TWENTY_ONE_RULES,
	TWENTY_ONE_TURN_MS,
	twentyOneTurnAt,
	type TwentyOneOutcome,
	type TwentyOnePhase,
} from './twentyOneView';

const p1 = 'p1';
const p2 = 'p2';
const p3 = 'p3';
const p4 = 'p4';
const gone = 'p5';

/**
 * The contract's example: hand 3 of 10, four players and the audience's seat, at two tables; p2
 * hit once and p3 stood.
 */
const play = {
	rules: 'v2',
	hand: 3,
	totalHands: 10,
	players: [p1, p2, p3, p4, AUDIENCE_SEAT],
	scores: { [p1]: 1, [p2]: 0, [p3]: 1, [p4]: 1, [AUDIENCE_SEAT]: 1 },
	wins: { [p1]: 1, [p2]: 0, [p3]: 1, [p4]: 1, [AUDIENCE_SEAT]: 1 },
	hands: {
		[p1]: { cards: ['9S'], hidden: 1, done: false },
		[p2]: { cards: ['KD'], hidden: 2, done: false },
		[p3]: { cards: ['AH'], hidden: 1, done: true },
		[p4]: { cards: ['10C'], hidden: 1, done: false },
		[AUDIENCE_SEAT]: { cards: ['6H'], hidden: 1, done: false },
	},
	tables: [
		[p1, p4, p2],
		[AUDIENCE_SEAT, p3],
	],
	dealtAt: 1794012300000,
	playEndsAt: 1794012321000,
	revealAt: 1794012295400,
	result: null,
	winners: [],
	tiebreak: 'none',
	endReason: null,
	double: false,
	options: { decideSec: 20 },
};

/** Every hand of the same deal, face up once it settled. */
const shown = {
	[p1]: { cards: ['9S', '7D', '4H'], done: true },
	[p2]: { cards: ['KD', '5S', '9C'], done: true },
	[p3]: { cards: ['AH', '7C'], done: true },
	[p4]: { cards: ['10C', '8D'], done: true },
	[AUDIENCE_SEAT]: { cards: ['6H', '10S'], done: true },
};

/** The contract's example of the same hand's result: p1 wins its table, and p2 went over. */
const outcomes = {
	[p1]: { outcome: 'win', points: 1 },
	[p4]: { outcome: 'lose', points: 0 },
	[p2]: { outcome: 'bust', points: 0 },
	[p3]: { outcome: 'win', points: 1 },
	[AUDIENCE_SEAT]: { outcome: 'lose', points: 0 },
};

const result = {
	...play,
	scores: { ...play.scores, [p1]: 2, [p3]: 2 },
	wins: { ...play.wins, [p1]: 2, [p3]: 2 },
	hands: shown,
	revealAt: 1794012314000,
	result: { outcomes },
};

/** The podium after the last hand, a tie on points broken by the hands won. */
const gameOver = {
	...result,
	hand: 10,
	scores: { [p1]: 6, [p2]: 3, [p3]: 6, [p4]: 4, [AUDIENCE_SEAT]: 2 },
	wins: { [p1]: 5, [p2]: 3, [p3]: 4, [p4]: 4, [AUDIENCE_SEAT]: 2 },
	winners: [p1],
	tiebreak: 'hands_won',
	endReason: 'completed',
};

/**
 * The podium of a game that stopped while a hand was played, as players left: that hand never
 * settled, so there's no result.
 */
const stopped = {
	...gameOver,
	players: [p1],
	hands: { [p1]: { cards: ['9S', '7D'], done: false } },
	result: null,
	winners: [p1],
	tiebreak: 'none',
	endReason: 'not_enough_players',
};

/** Each phase: views as the server sends them, and views that are off-shape for it. */
const PHASES: { readonly [Phase in TwentyOnePhase]: { good: object[]; offShape: object[] } } = {
	play: {
		good: [
			play,
			{ ...play, hand: 1, revealAt: 0, scores: {}, wins: {} },
			{ ...play, hand: 10, double: true },
			{ ...play, hands: { ...play.hands, [p2]: { cards: ['KD'], hidden: 4, done: false } } },
			{
				...play,
				players: [p1, p2],
				hands: { [p1]: play.hands[p1], [p2]: play.hands[p2] },
				tables: [[p1, p2]],
			},
			{ ...play, tables: [[p1, gone], ...play.tables] },
			{ ...play, options: { decideSec: 45 } },
		],
		offShape: [
			{ ...play, hands: { ...play.hands, [p1]: { cards: ['9S', '7D'], hidden: 1, done: false } } },
			{ ...play, hands: { ...play.hands, [p1]: { cards: [], hidden: 2, done: false } } },
			{ ...play, hands: { ...play.hands, [p1]: { cards: '9S', hidden: 1, done: false } } },
			{ ...play, hands: { ...play.hands, [p1]: { cards: ['11H'], hidden: 1, done: false } } },
			{ ...play, hands: { ...play.hands, [p1]: { cards: ['9X'], hidden: 1, done: false } } },
			{ ...play, hands: { ...play.hands, [p1]: { cards: [9], hidden: 1, done: false } } },
			{ ...play, hands: { ...play.hands, [p1]: { cards: ['9S'], done: false } } },
			{ ...play, hands: { ...play.hands, [p1]: { cards: ['9S'], hidden: 0, done: false } } },
			{ ...play, hands: { ...play.hands, [p1]: { cards: ['9S'], hidden: -1, done: false } } },
			{ ...play, hands: { ...play.hands, [p1]: { cards: ['9S'], hidden: 1.5, done: false } } },
			{ ...play, hands: { ...play.hands, [p1]: { cards: ['9S'], hidden: '1', done: false } } },
			{ ...play, hands: { ...play.hands, [p1]: { cards: ['9S'], hidden: 1 } } },
			{ ...play, hands: { ...play.hands, [p1]: { cards: ['9S'], hidden: 1, done: 'no' } } },
			{ ...play, hands: [play.hands[p1]] },
			{ ...play, hands: null },
			{ ...play, tables: [p1, p2] },
			{ ...play, tables: [[p1, 2]] },
			{ ...play, tables: null },
			{ ...play, hand: '3' },
			{ ...play, totalHands: null },
			{ ...play, players: [p1, 2] },
			{ ...play, scores: [] },
			{ ...play, wins: undefined },
			{ ...play, dealtAt: '1794012300000' },
			{ ...play, playEndsAt: null },
			{ ...play, revealAt: undefined },
			{ ...play, winners: null },
			{ ...play, tiebreak: 'coin' },
			{ ...play, endReason: 'host_ended' },
			{ ...play, double: 'no' },
			{ ...play, options: {} },
			{ ...play, options: { decideSec: '20' } },
			{ ...play, result: { outcomes: { [p1]: { outcome: 'natural', points: 1 } } } },
		],
	},
	result: {
		good: [
			result,
			{
				...result,
				result: {
					outcomes: {
						...outcomes,
						[p3]: { outcome: 'push', points: 1 },
						[AUDIENCE_SEAT]: { outcome: 'push', points: 1 },
					},
				},
			},
			{
				...result,
				hand: 10,
				double: true,
				result: { outcomes: { ...outcomes, [p1]: { outcome: 'win', points: 2 } } },
			},
			{
				...result,
				players: [p1, p2],
				hands: { [p1]: shown[p1], [p2]: shown[p2] },
				tables: [[p1, p2]],
				result: { outcomes: { [p1]: outcomes[p2], [p2]: outcomes[p2] } },
			},
			{
				...result,
				tables: [[p1, gone], ...result.tables],
				result: { outcomes: { ...outcomes, [gone]: { outcome: 'lose', points: 0 } } },
			},
			{
				...result,
				hands: { ...shown, [p1]: { cards: ['AS', 'KH'], done: true } },
			},
		],
		offShape: [
			{ ...result, result: null },
			{ ...result, result: undefined },
			{ ...result, result: { outcomes: { ...outcomes, [p1]: { outcome: 'natural', points: 1 } } } },
			{ ...result, result: { outcomes: { ...outcomes, [p1]: { outcome: 'dealer', points: 0 } } } },
			{ ...result, result: { outcomes: { ...outcomes, [p1]: { outcome: 'win' } } } },
			{ ...result, result: { outcomes: { ...outcomes, [p1]: { points: 1 } } } },
			{ ...result, result: { outcomes: { ...outcomes, [p1]: { outcome: 'win', points: '1' } } } },
			{ ...result, result: { outcomes: { ...outcomes, [p1]: 'win' } } },
			{ ...result, result: { outcomes: [outcomes[p1]] } },
			{ ...result, result: {} },
			{ ...result, hands: { ...shown, [p1]: { cards: ['9S', 'ZZ', '4H'], done: true } } },
			{ ...result, hands: { ...shown, [p1]: { cards: ['9S', '7D', '4h'], done: true } } },
			{ ...result, hands: { ...shown, [p1]: { cards: '9S 7D 4H', done: true } } },
			{ ...result, hands: { ...shown, [p1]: { cards: ['9S', '7D', '4H'] } } },
			{ ...result, hands: { ...shown, [p1]: null } },
		],
	},
	game_over: {
		good: [
			gameOver,
			stopped,
			{ ...gameOver, winners: [p1, p3], tiebreak: 'shared' },
			{ ...gameOver, winners: [p1, AUDIENCE_SEAT] },
			{ ...stopped, hands: {} },
		],
		offShape: [
			{ ...gameOver, endReason: null },
			{ ...gameOver, endReason: 'host_ended' },
			{ ...gameOver, tiebreak: 'right_answers' },
			{ ...gameOver, winners: null },
			{ ...gameOver, result: { outcomes: { [p1]: { outcome: 'natural', points: 1 } } } },
			{ ...gameOver, hands: { ...shown, [p1]: { cards: ['1S'], done: true } } },
		],
	},
};

describe('readTwentyOneGame', () => {
	it('reads the public view in each phase', () => {
		for (const phase of TWENTY_ONE_PHASES) {
			for (const view of PHASES[phase].good) {
				expect(readTwentyOneGame({ phase, view }), phase).toEqual({ phase, view });
			}
		}
	});

	it('refuses a view that is off-shape for its phase', () => {
		for (const phase of TWENTY_ONE_PHASES) {
			for (const view of PHASES[phase].offShape) {
				expect(
					() => readTwentyOneGame({ phase, view }),
					`${phase}: ${JSON.stringify(view)}`,
				).toThrow(ProtocolError);
			}
		}
	});

	it('refuses a hand in play showing other than its first card', () => {
		for (const cards of [[], ['9S', '7D'], ['9S', '7D', '4H']]) {
			const view = { ...play, hands: { ...play.hands, [p1]: { cards, hidden: 1, done: false } } };
			expect(() => readTwentyOneGame({ phase: 'play', view }), cards.join(' ')).toThrow(
				ProtocolError,
			);
		}
	});

	it('refuses what isn’t a view at all, in any phase', () => {
		for (const phase of TWENTY_ONE_PHASES) {
			for (const view of [null, undefined, [], 'play', 3, { rules: 'v2' }]) {
				expect(() => readTwentyOneGame({ phase, view }), phase).toThrow(ProtocolError);
			}
		}
	});

	it('says where a view is off-shape, never what it held', () => {
		const handOf = (hand: object) => ({ ...play, hands: { ...play.hands, [p1]: hand } });
		expect(() =>
			readTwentyOneGame({
				phase: 'play',
				view: handOf({ cards: ['9S', '7D'], hidden: 1, done: false }),
			}),
		).toThrow(/^game\.view\.hands\.\*\.cards: expected exactly one card, in play$/);
		expect(() =>
			readTwentyOneGame({
				phase: 'play',
				view: handOf({ cards: ['11H'], hidden: 1, done: false }),
			}),
		).toThrow(/^game\.view\.hands\.\*\.cards\[0\]: expected a card: a rank, then a suit$/);
		expect(() =>
			readTwentyOneGame({ phase: 'play', view: handOf({ cards: ['9S'], hidden: 0, done: false }) }),
		).toThrow(/^game\.view\.hands\.\*\.hidden: expected a whole number of cards, 1 or more$/);
		expect(() => readTwentyOneGame({ phase: 'result', view: { ...result, result: null } })).toThrow(
			/^game\.view\.result: expected the hand’s result, in result$/,
		);
		expect(() =>
			readTwentyOneGame({
				phase: 'result',
				view: { ...result, result: { outcomes: { [p1]: { outcome: 'natural', points: 1 } } } },
			}),
		).toThrow(/^game\.view\.result\.outcomes\.\*\.outcome: expected one of win, push, lose, bust$/);
		expect(() =>
			readTwentyOneGame({ phase: 'game_over', view: { ...gameOver, endReason: null } }),
		).toThrow(/^game\.view\.endReason: expected why it ended, in game_over$/);
	});

	it('narrows the view by its phase', () => {
		const open = readTwentyOneGame({ phase: 'play', view: play });
		if (open?.phase !== 'play') throw new Error('a play view should read as one');
		const first: TwentyOneCard = open.view.hands[p2]!.cards[0];
		const hidden: number = open.view.hands[p2]!.hidden;
		expect([first, hidden]).toEqual(['KD', 2]);
		expect(open.view.hands[p3]!.done).toBe(true);

		const settled = readTwentyOneGame({ phase: 'result', view: result });
		if (settled?.phase !== 'result') throw new Error('a result view should read as one');
		const outcome: TwentyOneOutcome = settled.view.result.outcomes[p2]!.outcome;
		expect(outcome).toBe('bust');
		expect(settled.view.hands[p1]!.cards).toEqual(['9S', '7D', '4H']);
		expect(settled.view.tables[1]).toEqual([AUDIENCE_SEAT, p3]);

		const over = readTwentyOneGame({ phase: 'game_over', view: stopped });
		if (over?.phase !== 'game_over') throw new Error('a game_over view should read as one');
		expect(over.view.endReason).toBe('not_enough_players');
		expect(over.view.result).toBeNull();
	});

	it('reads every hand face up once it settled, with nothing face down', () => {
		const hidden = { ...result, hands: { ...shown, [p1]: { ...shown[p1], hidden: 0 } } };
		const settled = readTwentyOneGame({ phase: 'result', view: hidden });
		expect(settled?.view).toEqual(result);
		expect(settled !== null && 'hidden' in settled.view.hands[p1]!).toBe(false);
	});

	it('leaves out fields it doesn’t know', () => {
		const game = readTwentyOneGame({
			phase: 'result',
			view: {
				...result,
				dealer: { cards: ['KS', '7H'] },
				hands: { ...shown, [p1]: { ...shown[p1], total: 20 } },
				result: { outcomes, dealer: 'lose' },
			},
		});
		expect(game?.view).toEqual(result);
	});

	it('reads a view of other rules than the duel’s as one it can’t show', () => {
		expect(TWENTY_ONE_RULES).toBe('v2');
		// With no `rules` at all, it isn't the duel's either.
		const dealer: Record<string, unknown> = { ...result };
		delete dealer.rules;
		for (const phase of [...TWENTY_ONE_PHASES, 'dealer']) {
			for (const rules of ['v1', 'v3', '', null, 2, undefined]) {
				expect(readTwentyOneGame({ phase, view: { ...play, rules } }), String(rules)).toBeNull();
			}
			expect(readTwentyOneGame({ phase, view: dealer }), phase).toBeNull();
			expect(readTwentyOneGame({ phase, view: { anything: true } }), phase).toBeNull();
		}
	});

	it('reads a phase this app doesn’t know as unknown, never as a failure', () => {
		for (const phase of ['deal', 'reveal', '', 'constructor', 'toString']) {
			expect(readTwentyOneGame({ phase, view: { rules: 'v2', anything: true } })).toBeNull();
		}
	});
});

describe('21’s outcomes', () => {
	it('are the contract’s', () => {
		expect(TWENTY_ONE_OUTCOMES).toEqual(['win', 'push', 'lose', 'bust']);
	});
});

describe('twentyOneTurnAt', () => {
	it('turns every hand face up the contract’s pause after the result starts', () => {
		expect(TWENTY_ONE_TURN_MS).toBe(600);
		expect(twentyOneTurnAt(result)).toBe(1794012314600);
		expect(twentyOneTurnAt({ revealAt: 0 })).toBe(TWENTY_ONE_TURN_MS);
	});
});
