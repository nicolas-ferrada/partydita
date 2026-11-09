import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { ProtocolError } from './parse';
import { RATE_PHASES, readRateGame, type RatePhase } from './rateView';

const ana = 'u-ana';
const beto = 'u-beto';
const caro = 'u-caro';
const dani = 'u-dani';

/** The first but of the contract's example, revealed. */
const snores = {
	id: 0,
	text: 'snores like a tractor',
	by: caro,
	target: 2,
	guesses: { [ana]: 3, [beto]: 2, [dani]: 5 },
	average: 3.3,
	miss: 1.3,
	points: { [ana]: 2, [beto]: 3, [dani]: 0 },
	writer: 2,
};

/** The second, the one on screen in the contract's example. */
const claps = {
	id: 1,
	text: 'claps when the plane lands',
	by: ana,
	target: 9,
	guesses: { [beto]: 8, [caro]: 9, [dani]: 6 },
	average: 7.7,
	miss: 1.3,
	points: { [beto]: 2, [caro]: 3, [dani]: 0 },
	writer: 2,
};

/** A but nobody guessed: no average, no miss, and nothing for its author. */
const unguessed = {
	id: 2,
	text: 'reads the terms and conditions',
	by: beto,
	target: 6,
	guesses: {},
	average: null,
	miss: null,
	points: {},
	writer: 0,
};

/** The contract's example: the reveal of round 1's second but. */
const reveal = {
	round: 1,
	totalRounds: 2,
	players: [ana, beto, caro, dani],
	scores: { [ana]: 4, [beto]: 5, [caro]: 5, [dani]: 0 },
	subject: 'Your boss',
	prompt: 'Your boss is a perfect 10, but…',
	writeEndsAt: 1767225645000,
	ready: [],
	index: 1,
	total: 4,
	current: { id: 1, text: 'claps when the plane lands' },
	raters: [],
	guessers: 0,
	guessed: 0,
	rated: [snores, claps],
	result: null,
	winners: [],
	endReason: null,
	options: { writeSec: 45, rateSec: 15 },
};

/** The same but before its reveal: who guessed it, never what, and out of how many. */
const rating = {
	...reveal,
	scores: { [ana]: 2, [beto]: 3, [caro]: 3, [dani]: 0 },
	raters: [beto, caro],
	guessers: 3,
	guessed: 2,
	rated: [snores],
};

/** The round's writing: who sent a but, never what, and no but on screen. */
const writing = {
	...reveal,
	scores: { [ana]: 0, [beto]: 0, [caro]: 0, [dani]: 0 },
	ready: [beto, dani],
	index: 0,
	total: 0,
	current: null,
	rated: [],
};

const result = {
	round: 1,
	points: { [ana]: 5, [beto]: 6, [caro]: 7, [dani]: 1 },
	clear: [0, 1],
	missed: null,
};

/** The round's result, after its last but: who is ready, the clearest buts and the most missed. */
const roundResult = {
	...reveal,
	scores: result.points,
	ready: [caro],
	index: 3,
	current: null,
	rated: [snores, claps, unguessed, { ...snores, id: 3, by: dani, target: 1, writer: 1 }],
	result,
};

/** The podium after the last round. */
const gameOver = {
	...roundResult,
	round: 2,
	ready: [],
	scores: { [ana]: 9, [beto]: 12, [caro]: 11, [dani]: 3 },
	result: { ...result, round: 2, clear: [], missed: 3 },
	winners: [beto],
	endReason: 'completed',
};

/** The podium of a game too few were left in, before any round finished. */
const stopped = {
	...writing,
	players: [ana, beto],
	ready: [],
	winners: [],
	endReason: 'not_enough_players',
};

/** Each phase: views as the server sends them, and views that are off-shape for it. */
const PHASES: { readonly [Phase in RatePhase]: { good: object[]; offShape: object[] } } = {
	writing: {
		good: [
			writing,
			{ ...writing, ready: [] },
			{ ...writing, round: 2, scores: rating.scores },
			{ ...writing, players: [ana, beto, caro, AUDIENCE_SEAT] },
		],
		offShape: [
			{ ...writing, rated: null },
			{ ...writing, ready: null },
			{ ...writing, subject: undefined },
			{ ...writing, prompt: null },
			{ ...writing, writeEndsAt: '1767225645000' },
			{ ...writing, scores: [] },
			{ ...writing, guessers: undefined },
			{ ...writing, guessed: undefined },
			{ ...writing, options: { writeSec: 45 } },
		],
	},
	rating: {
		good: [
			rating,
			{ ...rating, raters: [], guessed: 0 },
			{ ...rating, raters: [beto, caro, AUDIENCE_SEAT] },
			{ ...rating, raters: [beto, caro, dani], guessers: 2, guessed: 2 },
			{ ...rating, index: 0, current: { id: 0, text: snores.text }, rated: [] },
			{ ...rating, index: 3, current: { id: 3, text: snores.text } },
		],
		offShape: [
			{ ...rating, current: null },
			{ ...rating, current: { id: 1 } },
			{ ...rating, current: { id: 2, text: claps.text } },
			{ ...rating, index: 4, current: { id: 4, text: claps.text } },
			{ ...rating, index: -1, current: { id: -1, text: claps.text } },
			{ ...rating, index: 0.5, current: { id: 0.5, text: claps.text } },
			{ ...rating, guessers: undefined },
			{ ...rating, guessers: null },
			{ ...rating, guessers: '3' },
			{ ...rating, guessed: undefined },
			{ ...rating, raters: null },
			{ ...rating, rated: [{ ...snores, target: '2' }] },
		],
	},
	reveal: {
		good: [
			reveal,
			{ ...reveal, rated: [claps] },
			{ ...reveal, index: 2, current: { id: 2, text: unguessed.text }, rated: [unguessed] },
			{
				...reveal,
				rated: [snores, { ...claps, guesses: { ...claps.guesses, [AUDIENCE_SEAT]: 9 } }],
			},
		],
		offShape: [
			{ ...reveal, current: null },
			{ ...reveal, rated: [] },
			{ ...reveal, rated: [claps, snores] },
			{ ...reveal, rated: [snores] },
			{ ...reveal, index: 0 },
			{ ...reveal, index: 4, current: { id: 4, text: claps.text }, rated: [{ ...claps, id: 4 }] },
			{ ...reveal, rated: [snores, { ...claps, by: null }] },
			{ ...reveal, rated: [snores, { ...claps, guesses: { [beto]: '8' } }] },
			{ ...reveal, rated: [snores, { ...claps, average: '7.7' }] },
			{ ...reveal, rated: [snores, { ...claps, miss: undefined }] },
			{ ...reveal, rated: [snores, { ...claps, points: null }] },
			{ ...reveal, rated: [snores, { ...claps, writer: undefined }] },
		],
	},
	round_result: {
		good: [
			roundResult,
			{ ...roundResult, ready: [] },
			{ ...roundResult, result: { ...result, clear: [], missed: 2 } },
			{ ...writing, ready: [caro], result: { ...result, points: {}, clear: [] } },
		],
		offShape: [
			{ ...roundResult, result: null },
			{ ...roundResult, result: { ...result, clear: null } },
			{ ...roundResult, result: { ...result, missed: '2' } },
			{ ...roundResult, result: { ...result, points: undefined } },
			{ ...roundResult, result: { ...result, round: null } },
		],
	},
	game_over: {
		good: [
			gameOver,
			stopped,
			{ ...gameOver, winners: [beto, caro] },
			{ ...gameOver, winners: [beto, AUDIENCE_SEAT] },
			{ ...gameOver, endReason: 'not_enough_players' },
			{ ...gameOver, winners: [] },
		],
		offShape: [
			{ ...gameOver, endReason: null },
			{ ...gameOver, endReason: 'host_ended' },
			{ ...gameOver, winners: null },
			{ ...gameOver, result: { ...result, clear: [0], missed: undefined } },
		],
	},
};

describe('readRateGame', () => {
	it('reads the public view in each phase', () => {
		for (const phase of RATE_PHASES) {
			for (const view of PHASES[phase].good) {
				expect(readRateGame({ phase, view }), phase).toEqual({ phase, view });
			}
		}
	});

	it('refuses a view that is off-shape for its phase', () => {
		for (const phase of RATE_PHASES) {
			for (const view of PHASES[phase].offShape) {
				expect(() => readRateGame({ phase, view }), `${phase}: ${JSON.stringify(view)}`).toThrow(
					ProtocolError,
				);
			}
		}
	});

	it('refuses what isn’t a view at all, in any phase', () => {
		for (const phase of RATE_PHASES) {
			for (const view of [null, undefined, [], 'rating', { ...reveal, options: undefined }]) {
				expect(() => readRateGame({ phase, view }), phase).toThrow(ProtocolError);
			}
		}
	});

	it('says where a view is off-shape, never what it held', () => {
		expect(() => readRateGame({ phase: 'rating', view: { ...rating, current: null } })).toThrow(
			'game.view.current: expected the but on screen, in rating',
		);
		expect(() =>
			readRateGame({ phase: 'rating', view: { ...rating, guessers: undefined } }),
		).toThrow(/^game\.view\.guessers: expected a number$/);
		expect(() =>
			readRateGame({ phase: 'rating', view: { ...rating, current: { id: 2, text: 'x' } } }),
		).toThrow('game.view.current.id: expected the index on screen, in rating');
		expect(() => readRateGame({ phase: 'reveal', view: { ...reveal, rated: [snores] } })).toThrow(
			'game.view.rated: expected the but on screen last, in reveal',
		);
		expect(() =>
			readRateGame({
				phase: 'reveal',
				view: { ...reveal, index: 4, current: { id: 4, text: 'x' }, rated: [{ ...claps, id: 4 }] },
			}),
		).toThrow('game.view.index: expected one of the round’s buts, in reveal');
		expect(() =>
			readRateGame({ phase: 'round_result', view: { ...roundResult, result: null } }),
		).toThrow('game.view.result: expected the round’s result, in round_result');
		expect(() =>
			readRateGame({ phase: 'game_over', view: { ...gameOver, endReason: null } }),
		).toThrow('game.view.endReason: expected why it ended, in game_over');
	});

	it('narrows the view by its phase', () => {
		const guessing = readRateGame({ phase: 'rating', view: rating });
		if (guessing?.phase !== 'rating') throw new Error('a rating view should read as one');
		const text: string = guessing.view.current.text;
		expect(text).toBe('claps when the plane lands');
		expect([guessing.view.guessed, guessing.view.guessers]).toEqual([2, 3]);

		const revealed = readRateGame({ phase: 'reveal', view: reveal });
		if (revealed?.phase !== 'reveal') throw new Error('a reveal view should read as one');
		expect(revealed.view.rated.at(-1)?.id).toBe(revealed.view.current.id);

		const ended = readRateGame({ phase: 'round_result', view: roundResult });
		if (ended?.phase !== 'round_result') throw new Error('a round_result view should read as one');
		const clear: readonly number[] = ended.view.result.clear;
		expect(clear).toEqual([0, 1]);

		const over = readRateGame({ phase: 'game_over', view: stopped });
		if (over?.phase !== 'game_over') throw new Error('a game_over view should read as one');
		expect(over.view.endReason).toBe('not_enough_players');
		expect(over.view.result).toBeNull();
	});

	it('leaves out fields it doesn’t know', () => {
		const game = readRateGame({
			phase: 'reveal',
			view: { ...reveal, mood: 'tense', current: { ...reveal.current, by: ana } },
		});
		expect(game?.view).toEqual(reveal);
	});

	it('reads a phase this app doesn’t know as unknown, never as a failure', () => {
		for (const phase of ['voting', 'lobby', '', 'constructor', 'toString']) {
			expect(readRateGame({ phase, view: { anything: true } })).toBeNull();
		}
	});
});
