import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { IMPOSTOR_PHASES, readImpostorGame, type ImpostorPhase } from './impostorView';
import { ProtocolError } from './parse';

const luna = 'p-luna';
const beto = 'p-beto';
const caro = 'p-caro';
const dani = 'p-dani';
const fruits = { id: 'fruits_vegetables', name: 'Fruits & vegetables', emoji: '🍎' };

/** Round 2 of 3 as it starts: the same shape in every phase, each filling its own parts. */
const start = {
	round: 2,
	totalRounds: 3,
	players: [luna, beto, caro, dani],
	scores: { [luna]: 1, [beto]: 2, [caro]: 0, [dani]: 0, [AUDIENCE_SEAT]: 1 },
	category: fruits,
	order: [caro, dani, luna, beto],
	laps: 2,
	turn: 0,
	lap: 1,
	currentTurn: null,
	clues: [],
	acks: [luna],
	ready: [],
	suspicions: {},
	voted: [],
	runoff: false,
	candidates: null,
	reveal: null,
	guess: null,
	result: null,
	history: [{ round: 1, word: 'banana', impostorId: beto, outcome: 'escaped' }],
	winners: [],
	endReason: null,
	options: { hideWord: 'auto', rounds: 3, region: '', timeScale: 1 },
};

const clues = [
	{ by: caro, lap: 1, turn: 0, text: 'red' },
	{ by: dani, lap: 1, turn: 1, text: 'crunchy' },
	{ by: luna, lap: 1, turn: 2, text: null, missed: 'timeout' },
	{ by: beto, lap: 1, turn: 3, text: 'pie filling' },
	{ by: caro, lap: 2, turn: 4, text: null, missed: 'host' },
];

const ballot = {
	runoff: false,
	votes: { [luna]: beto, [beto]: caro, [caro]: beto, [dani]: caro, [AUDIENCE_SEAT]: dani },
	tally: { [beto]: 2, [caro]: 2, [dani]: 1 },
	accusedId: null,
	tiedIds: [beto, caro],
	accusedIsImpostor: null,
};
const runoffBallot = {
	runoff: true,
	votes: { [luna]: beto, [caro]: beto, [dani]: caro },
	tally: { [beto]: 2, [caro]: 1 },
	accusedId: beto,
	tiedIds: [],
	accusedIsImpostor: true,
};
const guess = {
	impostorId: beto,
	options: [
		'apple',
		'pear',
		'plum',
		'kiwi',
		'lime',
		'fig',
		'date',
		'peach',
		'grape',
		'melon',
		'lemon',
		'mango',
	],
	attemptsLeft: 1,
	tried: [3],
};
const result = {
	word: 'apple',
	impostorId: beto,
	outcome: 'caught',
	points: { [luna]: 2, [caro]: 1, [dani]: 1, [AUDIENCE_SEAT]: 1 },
	guess: 'kiwi',
	audienceGuess: 'apple',
};

const voting = { ...start, acks: [luna, beto, caro, dani], clues, turn: 8, lap: 3 };

/** Each phase: views as the server sends them, and views that are off-shape for it. */
const PHASES: { readonly [Phase in ImpostorPhase]: { good: object[]; offShape: object[] } } = {
	role_reveal: {
		good: [start, { ...start, round: 1, history: [], acks: [] }],
		offShape: [
			{ ...start, acks: luna },
			{ ...start, category: { id: 'fruits_vegetables', name: 'Fruits & vegetables' } },
		],
	},
	clues: {
		good: [
			{ ...start, turn: 5, lap: 2, currentTurn: dani, clues },
			{ ...start, turn: 0, lap: 1, currentTurn: caro, clues: [] },
		],
		offShape: [
			{ ...start, turn: 5, lap: 2, currentTurn: null, clues },
			{ ...start, currentTurn: dani, clues: [{ by: luna, lap: 1, turn: 2, missed: 'timeout' }] },
			{ ...start, currentTurn: dani, clues: [{ ...clues[0], missed: 'asleep' }] },
		],
	},
	discussion: {
		good: [{ ...voting, ready: [luna], suspicions: { [luna]: beto, [caro]: beto } }],
		offShape: [{ ...voting, suspicions: { [luna]: 3 } }],
	},
	vote: {
		good: [
			{ ...voting, voted: [luna, AUDIENCE_SEAT] },
			{ ...voting, runoff: true, candidates: [beto, caro], reveal: ballot, voted: [dani] },
		],
		offShape: [
			{ ...voting, runoff: true, candidates: null, reveal: ballot },
			{ ...voting, runoff: true, candidates: [beto, caro], reveal: null },
			{ ...voting, voted: null },
		],
	},
	vote_result: {
		good: [
			{ ...voting, reveal: ballot },
			{ ...voting, runoff: true, candidates: [beto, caro], reveal: runoffBallot },
		],
		offShape: [
			{ ...voting, reveal: null },
			{ ...voting, reveal: { ...ballot, accusedIsImpostor: 'no' } },
		],
	},
	impostor_guess: {
		good: [{ ...voting, reveal: runoffBallot, guess }],
		offShape: [
			{ ...voting, reveal: runoffBallot, guess: null },
			{ ...voting, reveal: null, guess },
			{ ...voting, reveal: runoffBallot, guess: { ...guess, tried: ['kiwi'] } },
		],
	},
	round_result: {
		good: [
			{ ...voting, reveal: runoffBallot, result },
			{
				...start,
				result: {
					word: 'apple',
					impostorId: beto,
					outcome: 'aborted',
					points: {},
					reason: 'impostor_left',
				},
			},
		],
		offShape: [
			{ ...voting, reveal: runoffBallot, result: null },
			{ ...voting, result: { ...result, outcome: 'tied' } },
			{ ...voting, result: { ...result, reason: 'bored' } },
		],
	},
	game_over: {
		good: [
			{ ...voting, result, winners: [luna, AUDIENCE_SEAT], endReason: 'completed' },
			{ ...voting, result, winners: [beto], endReason: 'not_enough_players' },
		],
		offShape: [
			{ ...voting, result, winners: [luna], endReason: null },
			{ ...voting, result: null, winners: [luna], endReason: 'completed' },
			{ ...voting, result, winners: [luna], endReason: 'host_ended' },
		],
	},
};

describe('readImpostorGame', () => {
	it('reads the public view in each phase', () => {
		for (const phase of IMPOSTOR_PHASES) {
			for (const view of PHASES[phase].good) {
				expect(readImpostorGame({ phase, view }), phase).toEqual({ phase, view });
			}
		}
	});

	it('refuses a view that is off-shape for its phase', () => {
		for (const phase of IMPOSTOR_PHASES) {
			for (const view of PHASES[phase].offShape) {
				expect(() => readImpostorGame({ phase, view }), phase).toThrow(ProtocolError);
			}
		}
	});

	it('refuses what isn’t a view at all, in any phase', () => {
		for (const phase of IMPOSTOR_PHASES) {
			for (const view of [null, undefined, [], 'clues', { ...start, options: undefined }]) {
				expect(() => readImpostorGame({ phase, view }), phase).toThrow(ProtocolError);
			}
		}
	});

	it('says where a view is off-shape, never what it held', () => {
		const view = { ...start, turn: 5, lap: 2, currentTurn: null, clues };
		expect(() => readImpostorGame({ phase: 'clues', view })).toThrow(
			'game.view.currentTurn: expected whose turn it is, in clues',
		);
		expect(() => readImpostorGame({ phase: 'clues', view: { ...start, scores: 'apple' } })).toThrow(
			/^game\.view\.scores: expected an object$/,
		);
	});

	it('narrows the view by its phase', () => {
		const game = readImpostorGame({ phase: 'clues', view: PHASES.clues.good[0] });
		if (game?.phase !== 'clues') throw new Error('a clues view should read as one');
		const turn: string = game.view.currentTurn;
		expect(turn).toBe(dani);

		const vote = readImpostorGame({ phase: 'vote', view: PHASES.vote.good[1] });
		if (vote?.phase !== 'vote' || !vote.view.runoff) throw new Error('a runoff should read as one');
		const candidates: readonly string[] = vote.view.candidates;
		expect(candidates).toEqual([beto, caro]);
	});

	it('keeps a clue’s and a result’s optional parts missing, and leaves out fields it doesn’t know', () => {
		const view = {
			...voting,
			reveal: runoffBallot,
			result: { word: 'apple', impostorId: beto, outcome: 'escaped', points: { [beto]: 2 } },
			clues: [{ ...clues[0], at: 3 }],
			mood: 'tense',
		};
		const game = readImpostorGame({ phase: 'round_result', view });
		if (game?.phase !== 'round_result') throw new Error('a round_result should read as one');
		expect('mood' in game.view).toBe(false);
		expect(game.view.clues).toEqual([clues[0]]);
		expect(['reason', 'guess', 'audienceGuess'].some((key) => key in game.view.result)).toBe(false);
	});

	it('reads a phase this app doesn’t know as unknown, never as a failure', () => {
		for (const phase of ['confession', '', 'constructor', 'toString']) {
			expect(readImpostorGame({ phase, view: { anything: true } })).toBeNull();
		}
	});
});
