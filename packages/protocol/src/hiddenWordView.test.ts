import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { HIDDEN_WORD_PHASES, readHiddenWordGame, type HiddenWordPhase } from './hiddenWordView';
import { ProtocolError } from './parse';

const a = 'player-a';
const b = 'player-b';
const c = 'player-c';

/** The contract's example: word 2 of 5, "POLAR BEAR", player-a's turn. */
const turn = {
	round: 2,
	totalRounds: 5,
	players: [a, b, c],
	order: [b, c, a],
	scores: { [a]: 7, [b]: 7, [c]: 13 },
	category: { id: 'animals', name: 'Animals' },
	board: [null, 'O', null, 'A', null, ' ', null, 'E', 'A', null],
	alphabet: 'abcdefghijklmnopqrstuvwxyz',
	guessed: ['a', 'e', 't', 'o'],
	hits: ['a', 'e', 'o'],
	misses: 2,
	maxMisses: 8,
	wrongWords: [{ by: c, text: 'POLAR STAR' }],
	turn: 20,
	turnOf: a,
	last: { kind: 'guess', by: c, text: 'POLAR STAR', right: false, points: 0 },
	ready: [],
	result: null,
	history: [{ word: 'KANGAROO', outcome: 'completed', by: c }],
	winners: [],
	endReason: null,
	options: { turnSec: 0 },
};

/** The contract's example result: player-a guessed it. */
const result = {
	round: 2,
	word: 'POLAR BEAR',
	outcome: 'guessed',
	by: a,
	points: { [a]: 10, [b]: 3, [c]: 1 },
};

const wordResult = {
	...turn,
	scores: { [a]: 17, [b]: 7, [c]: 13 },
	board: ['P', 'O', 'L', 'A', 'R', ' ', 'B', 'E', 'A', 'R'],
	turn: 21,
	turnOf: null,
	last: { kind: 'guess', by: a, text: 'POLAR BEAR', right: true, points: 10 },
	ready: [b],
	result,
	history: [...turn.history, { word: 'POLAR BEAR', outcome: 'guessed', by: a }],
};

const popped = {
	...wordResult,
	misses: 8,
	last: { kind: 'letter', by: b, letter: 'z', hits: 0 },
	result: { ...result, outcome: 'popped', by: null, points: { [a]: 0, [b]: 2, [c]: 1 } },
};

/** Each phase: views as the server sends them, and views that are off-shape for it. */
const PHASES: { readonly [Phase in HiddenWordPhase]: { good: object[]; offShape: object[] } } = {
	turn: {
		good: [
			turn,
			{ ...turn, last: null, wrongWords: [], guessed: [], hits: [], misses: 0 },
			{ ...turn, last: { kind: 'letter', by: b, letter: 'o', hits: 1 } },
			{ ...turn, last: { kind: 'timeout', by: AUDIENCE_SEAT } },
			{ ...turn, players: [...turn.players, AUDIENCE_SEAT], turnOf: AUDIENCE_SEAT },
			{
				...turn,
				board: ['A', null, 'O', ' ', null, 'U', null, null, null, null],
				alphabet: 'abcdefghijklmnñopqrstuvwxyz',
				category: { id: 'celebrations', name: 'Celebraciones' },
			},
			{ ...turn, next: b },
			{ ...turn, next: null },
		],
		offShape: [
			{ ...turn, turnOf: null },
			{ ...turn, maxMisses: undefined },
			{ ...turn, maxMisses: null },
			{ ...turn, board: 'POLAR BEAR' },
			{ ...turn, board: [null, 'O', 3] },
			{ ...turn, alphabet: ['a', 'b'] },
			{ ...turn, category: { id: 'animals' } },
			{ ...turn, wrongWords: [{ by: c }] },
			{ ...turn, last: { kind: 'letter', by: b, letter: 'o' } },
			{ ...turn, last: { kind: 'guess', by: c, text: 'POLAR STAR', right: 'no', points: 0 } },
			{ ...turn, last: { kind: 'shrug', by: b } },
			{ ...turn, next: 3 },
			{ ...turn, options: { turnSec: '0' } },
		],
	},
	word_result: {
		good: [wordResult, popped, { ...wordResult, ready: [] }],
		offShape: [
			{ ...wordResult, result: null },
			{ ...wordResult, result: { ...result, outcome: 'abandoned' } },
			{ ...wordResult, result: { ...result, by: undefined } },
			{ ...wordResult, result: { ...result, points: [] } },
			{ ...wordResult, ready: null },
		],
	},
	game_over: {
		good: [
			{ ...wordResult, round: 5, ready: [], winners: [a], endReason: 'completed' },
			{ ...popped, round: 5, ready: [], winners: [], endReason: 'completed' },
			// Stopped mid-word: the word shows whole, with no result.
			{ ...turn, turnOf: null, board: wordResult.board, endReason: 'not_enough_players' },
		],
		offShape: [
			{ ...wordResult, winners: [a], endReason: null },
			{ ...wordResult, winners: [a], endReason: 'host_ended' },
			{ ...wordResult, winners: null, endReason: 'completed' },
			{
				...wordResult,
				history: [{ word: 'KANGAROO', outcome: 'completed' }],
				endReason: 'completed',
			},
		],
	},
};

describe('readHiddenWordGame', () => {
	it('reads the public view in each phase', () => {
		for (const phase of HIDDEN_WORD_PHASES) {
			for (const view of PHASES[phase].good) {
				expect(readHiddenWordGame({ phase, view }), phase).toEqual({ phase, view });
			}
		}
	});

	it('refuses a view that is off-shape for its phase', () => {
		for (const phase of HIDDEN_WORD_PHASES) {
			for (const view of PHASES[phase].offShape) {
				expect(() => readHiddenWordGame({ phase, view }), phase).toThrow(ProtocolError);
			}
		}
	});

	it('refuses what isn’t a view at all, in any phase', () => {
		for (const phase of HIDDEN_WORD_PHASES) {
			for (const view of [null, undefined, [], 'turn', { ...turn, options: undefined }]) {
				expect(() => readHiddenWordGame({ phase, view }), phase).toThrow(ProtocolError);
			}
		}
	});

	it('says where a view is off-shape, never what it held', () => {
		expect(() => readHiddenWordGame({ phase: 'turn', view: { ...turn, turnOf: null } })).toThrow(
			'game.view.turnOf: expected whose turn it is, in turn',
		);
		expect(() =>
			readHiddenWordGame({ phase: 'turn', view: { ...turn, maxMisses: undefined } }),
		).toThrow(/^game\.view\.maxMisses: expected a number$/);
		expect(() =>
			readHiddenWordGame({ phase: 'word_result', view: { ...wordResult, result: null } }),
		).toThrow('game.view.result: expected the word’s result, in word_result');
	});

	it('narrows the view by its phase', () => {
		const game = readHiddenWordGame({ phase: 'turn', view: turn });
		if (game?.phase !== 'turn') throw new Error('a turn view should read as one');
		const whose: string = game.view.turnOf;
		expect(whose).toBe(a);

		const ended = readHiddenWordGame({ phase: 'word_result', view: wordResult });
		if (ended?.phase !== 'word_result') throw new Error('a word_result view should read as one');
		expect(ended.view.result.by).toBe(a);

		const over = readHiddenWordGame({ phase: 'game_over', view: PHASES.game_over.good[2] });
		if (over?.phase !== 'game_over') throw new Error('a game_over view should read as one');
		expect(over.view.endReason).toBe('not_enough_players');
		expect(over.view.result).toBeNull();
	});

	it('tells each last move by its kind', () => {
		const lasts = PHASES.turn.good.map((view) => readHiddenWordGame({ phase: 'turn', view }));
		const kinds = lasts.map((game) => game?.view.last?.kind ?? null);
		expect(kinds).toEqual(['guess', null, 'letter', 'timeout', 'guess', 'guess', 'guess', 'guess']);
		const game = lasts[2];
		if (game?.view.last?.kind !== 'letter') throw new Error('a letter should read as one');
		const hits: number = game.view.last.hits;
		expect(hits).toBe(1);
	});

	it('leaves who comes next missing when the server doesn’t say, and fields it doesn’t know out', () => {
		const game = readHiddenWordGame({
			phase: 'turn',
			view: { ...turn, mood: 'tense', last: { ...turn.last, at: 3 } },
		});
		expect(game?.view).toEqual(turn);
		expect(game !== null && 'next' in game.view).toBe(false);
		expect(game !== null && 'mood' in game.view).toBe(false);
	});

	it('reads a view of the game’s earlier rules as one it can’t show', () => {
		for (const phase of [...HIDDEN_WORD_PHASES, 'collect', 'reveal']) {
			expect(readHiddenWordGame({ phase, view: { ...turn, rules: 'v2' } }), phase).toBeNull();
			expect(
				readHiddenWordGame({ phase, view: { rules: 'v2', anything: true } }),
				phase,
			).toBeNull();
		}
	});

	it('reads a phase this app doesn’t know as unknown, never as a failure', () => {
		for (const phase of ['vote', '', 'constructor', 'toString']) {
			expect(readHiddenWordGame({ phase, view: { anything: true } })).toBeNull();
		}
	});
});
