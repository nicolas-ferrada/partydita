import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { ProtocolError } from './parse';
import { readRateGame } from './rateView';
import {
	readShuffleGame,
	shuffleRoundPhase,
	SHUFFLE_PHASES,
	type ShuffleGame,
} from './shuffleView';

const a = 'u-ana';
const b = 'u-beto';
const c = 'u-caro';
const d = 'u-dani';

const SPIN_AT = 1767225600000;

/**
 * The round game's own view: the contract's example of a Rate round in `writing`, with the counts
 * of guessers Rate's own view has in every phase.
 */
const rateWriting = {
	round: 1,
	totalRounds: 1,
	players: [a, b, c, d],
	scores: { [a]: 0, [b]: 0, [c]: 0, [d]: 0 },
	subject: 'Your boss',
	prompt: 'Your boss is a perfect 10, but…',
	writeEndsAt: 1767225649000,
	ready: [b],
	index: 0,
	total: 0,
	current: null,
	raters: [],
	rated: [],
	guessers: 0,
	guessed: 0,
	result: null,
	winners: [],
	endReason: null,
	options: { writeSec: 45, rateSec: 15 },
};

/** The round in progress, in the contract's example. */
const current = {
	game: 'rate',
	phase: 'writing',
	deadline: 1767225650500,
	view: rateWriting,
};

/** The contract's example of two finished rounds. */
const quizRound = {
	game: 'quiz',
	places: { [a]: 1, [b]: 2, [c]: 3, [d]: null },
	points: { [a]: 10, [b]: 7, [c]: 5, [d]: 0 },
	double: false,
};
const twentyOneRound = {
	game: 'twenty_one',
	places: { [a]: 2, [b]: 1, [c]: null, [d]: 2 },
	points: { [a]: 7, [b]: 10, [c]: 0, [d]: 7 },
	double: false,
};

/** The contract's example: round 3 of 5, a Rate round in `writing`. */
const round = {
	stage: 3,
	stages: 5,
	double: false,
	pool: ['impostor', 'tutti_frutti', 'rate', 'dilemma', 'hidden_word', 'quiz', 'twenty_one'],
	players: [a, b, c, d],
	scores: { [a]: 17, [b]: 17, [c]: 5, [d]: 7 },
	wins: { [a]: 1, [b]: 1, [c]: 0, [d]: 0 },
	next: null,
	spinAt: SPIN_AT,
	skippedNow: null,
	current,
	history: [quizRound, twentyOneRound],
	winners: [],
	tiebreak: 'none',
	endReason: null,
};

/** The same round's spin, the wheel landing on Rate. */
const spin = { ...round, current: null, next: 'rate' };

/** The spin again after the host skipped Trivia, which the wheel had picked. */
const skipped = { ...spin, next: 'dilemma', skippedNow: 'quiz', spinAt: SPIN_AT + 9000 };

/** The Rate round's standings: the last round in the history is the one just played. */
const rateRound = {
	game: 'rate',
	places: { [a]: 2, [b]: null, [c]: 1, [d]: 3 },
	points: { [a]: 7, [b]: 0, [c]: 10, [d]: 5 },
	double: false,
};
const standings = {
	...round,
	current: null,
	scores: { [a]: 24, [b]: 17, [c]: 15, [d]: 12 },
	wins: { [a]: 1, [b]: 1, [c]: 1, [d]: 0 },
	history: [quizRound, twentyOneRound, rateRound],
};

/** The podium after the last round, a double one, with a tie broken by rounds won. */
const lastRound = {
	game: 'dilemma',
	places: { [a]: 1, [b]: 1, [c]: 3, [d]: null },
	points: { [a]: 20, [b]: 20, [c]: 10, [d]: 0 },
	double: true,
};
const gameOver = {
	...standings,
	stage: 5,
	double: true,
	scores: { [a]: 44, [b]: 44, [c]: 25, [d]: 12 },
	wins: { [a]: 3, [b]: 2, [c]: 1, [d]: 0 },
	history: [quizRound, twentyOneRound, rateRound, quizRound, lastRound],
	winners: [a],
	tiebreak: 'stage_wins',
	endReason: 'completed',
};

/** The podium of a match too few were left in, before any round ended. */
const stopped = {
	...spin,
	next: null,
	players: [a],
	scores: { [a]: 0, [b]: 0 },
	wins: { [a]: 0, [b]: 0 },
	history: [],
	winners: [a],
	endReason: 'not_enough_players',
};

/** A round the audience's seat played in, which ranks it and may make it a winner. */
const audience = {
	...gameOver,
	scores: { ...gameOver.scores, [AUDIENCE_SEAT]: 50 },
	wins: { ...gameOver.wins, [AUDIENCE_SEAT]: 2 },
	history: [{ ...lastRound, places: { ...lastRound.places, [AUDIENCE_SEAT]: 1 } }],
	winners: [AUDIENCE_SEAT],
	tiebreak: 'none',
};

/** Each phase as the room names it: views as the server sends them, and views off-shape for it. */
const PHASES: readonly { phase: string; good: object[]; offShape: object[] }[] = [
	{
		phase: 'spin',
		good: [
			spin,
			skipped,
			{ ...spin, stage: 1, history: [], scores: { [a]: 0, [b]: 0 }, wins: {} },
			{ ...spin, double: true, stage: 5 },
			{ ...spin, pool: ['quiz', 'rate'], next: 'quiz' },
			{ ...spin, next: 'karaoke', pool: [...spin.pool, 'karaoke'] },
			{ ...spin, history: [{ ...quizRound, game: 'doubt' }] },
		],
		offShape: [
			{ ...spin, next: null },
			{ ...spin, next: 7 },
			{ ...spin, current },
			{ ...spin, skippedNow: 3 },
			{ ...spin, spinAt: null },
			{ ...spin, spinAt: '1767225600000' },
			{ ...spin, stage: '3' },
			{ ...spin, stages: null },
			{ ...spin, double: 'false' },
			{ ...spin, pool: null },
			{ ...spin, pool: ['quiz', 7] },
			{ ...spin, players: [a, null] },
			{ ...spin, scores: [] },
			{ ...spin, wins: null },
			{ ...spin, wins: { [a]: '1' } },
			{ ...spin, history: null },
			{ ...spin, history: [{ ...quizRound, game: null }] },
			{ ...spin, winners: null },
			{ ...spin, tiebreak: 'coin' },
			{ ...spin, endReason: 'host_ended' },
		],
	},
	{
		phase: 'rate:writing',
		good: [
			round,
			{ ...round, double: true, stage: 5 },
			{ ...round, current: { ...current, deadline: null } },
			{ ...round, current: { ...current, view: null } },
			{ ...round, history: [] },
		],
		offShape: [
			{ ...round, current: null },
			{ ...round, current: { ...current, game: 'quiz' } },
			{ ...round, current: { ...current, phase: 'rating' } },
			{ ...round, current: { ...current, game: 'rate:writing', phase: '' } },
			{ ...round, current: { ...current, deadline: '1767225650500' } },
			{ ...round, current: { ...current, deadline: undefined } },
			{ ...round, current: { ...current, view: undefined } },
			{ ...round, current: { game: 'rate', phase: 'writing', deadline: 1767225650500 } },
			{ ...round, current: 'rate' },
			{ ...round, history: [{ ...quizRound, places: { [a]: '1' } }] },
			{ ...round, history: [{ ...quizRound, places: [1, 2] }] },
			{ ...round, history: [{ ...quizRound, points: { [a]: null } }] },
			{ ...round, history: [{ ...quizRound, double: 0 }] },
			{ ...round, history: [{ ...quizRound, double: undefined }] },
		],
	},
	{
		phase: 'standings',
		good: [
			standings,
			{ ...standings, history: [rateRound] },
			{ ...standings, history: [{ ...rateRound, game: 'karaoke' }] },
			{ ...standings, history: [{ ...rateRound, places: { [a]: null }, points: { [a]: 0 } }] },
		],
		offShape: [
			{ ...standings, history: [] },
			{ ...standings, history: null },
			{ ...standings, current },
			{ ...standings, history: [{ ...rateRound, points: undefined }] },
		],
	},
	{
		phase: 'game_over',
		good: [
			gameOver,
			stopped,
			audience,
			{ ...gameOver, winners: [a, b], tiebreak: 'shared' },
			{ ...gameOver, scores: { ...gameOver.scores, [a]: 50 }, tiebreak: 'none' },
			{ ...gameOver, history: [{ ...quizRound, game: 'tap' }, lastRound] },
			{ ...stopped, winners: [] },
		],
		offShape: [
			{ ...gameOver, endReason: null },
			{ ...gameOver, endReason: 'host_ended' },
			{ ...gameOver, current },
			{ ...gameOver, tiebreak: 'right_answers' },
			{ ...gameOver, winners: [a, 2] },
			{ ...gameOver, history: [{ ...lastRound, places: { [a]: true } }] },
		],
	},
];

describe('shuffleRoundPhase', () => {
	it('splits a round’s room phase into the round’s game and its own phase', () => {
		expect(shuffleRoundPhase('rate:writing')).toEqual({ game: 'rate', phase: 'writing' });
		expect(shuffleRoundPhase('quiz:question')).toEqual({ game: 'quiz', phase: 'question' });
		expect(shuffleRoundPhase('twenty_one:play')).toEqual({ game: 'twenty_one', phase: 'play' });
		expect(shuffleRoundPhase('doubt:bid')).toEqual({ game: 'doubt', phase: 'bid' });
	});

	it('splits at the first colon only', () => {
		expect(shuffleRoundPhase('karaoke:verse:2')).toEqual({ game: 'karaoke', phase: 'verse:2' });
	});

	it('finds no round in the Zapping’s own phases, nor in one with a half missing', () => {
		for (const phase of [...SHUFFLE_PHASES, 'writing', '', ':', 'rate:', ':writing']) {
			expect(shuffleRoundPhase(phase), phase).toBeNull();
		}
	});
});

describe('readShuffleGame', () => {
	it('reads the public view in each phase, and any round’s as a round', () => {
		for (const { phase, good } of PHASES) {
			const as = phase.includes(':') ? 'round' : phase;
			for (const view of good) {
				expect(readShuffleGame({ phase, view }), phase).toEqual({ phase: as, view });
			}
		}
	});

	it('refuses a view that is off-shape for its phase', () => {
		for (const { phase, offShape } of PHASES) {
			for (const view of offShape) {
				expect(() => readShuffleGame({ phase, view }), `${phase}: ${JSON.stringify(view)}`).toThrow(
					ProtocolError,
				);
			}
		}
	});

	it('refuses what isn’t a view at all, in any phase', () => {
		for (const { phase } of PHASES) {
			for (const view of [null, undefined, [], 'spin', { ...spin, wins: undefined }]) {
				expect(() => readShuffleGame({ phase, view }), phase).toThrow(ProtocolError);
			}
		}
	});

	it('refuses a round whose game or phase isn’t the one the room’s phase names', () => {
		const rounds = [
			['quiz:question', current],
			['rate:rating', current],
			['rate:writing', { ...current, game: 'quiz' }],
			['rate:writing', { ...current, phase: 'reveal' }],
			['twenty_one:play', { ...current, game: 'twenty_one', phase: 'stand' }],
		] as const;
		for (const [phase, run] of rounds) {
			expect(() => readShuffleGame({ phase, view: { ...round, current: run } }), phase).toThrow(
				ProtocolError,
			);
		}
	});

	it('reads a round of any game, one this app doesn’t know included', () => {
		const karaoke = { game: 'karaoke', phase: 'sing', deadline: null, view: { lyrics: [] } };
		expect(
			readShuffleGame({ phase: 'karaoke:sing', view: { ...round, current: karaoke } }),
		).toEqual({ phase: 'round', view: { ...round, current: karaoke } });
		const doubt = { game: 'doubt', phase: 'bid', deadline: 1, view: {} };
		expect(readShuffleGame({ phase: 'doubt:bid', view: { ...round, current: doubt } })?.phase).toBe(
			'round',
		);
	});

	it('reads a round in a phase its game doesn’t have, for that game’s own reader to say', () => {
		const bonus = { ...current, game: 'quiz', phase: 'bonus', view: { anything: true } };
		const game = readShuffleGame({ phase: 'quiz:bonus', view: { ...round, current: bonus } });
		expect(game).toEqual({ phase: 'round', view: { ...round, current: bonus } });
	});

	it('hands the round’s phase, deadline and view on as they came, for its game’s reader', () => {
		const newer = { ...rateWriting, mood: 'tense', options: { ...rateWriting.options, x: 1 } };
		const game = readShuffleGame({
			phase: 'rate:writing',
			view: { ...round, current: { ...current, view: newer } },
		});
		if (game?.phase !== 'round') throw new Error('a round should read as one');
		expect(game.view.current.view).toBe(newer);
		const rate = readRateGame(game.view.current);
		expect(rate?.phase).toBe('writing');
		expect(rate?.view).toEqual(rateWriting);
	});

	it('says where a view is off-shape, never what it held', () => {
		expect(() => readShuffleGame({ phase: 'spin', view: { ...spin, next: null } })).toThrow(
			/^game\.view\.next: expected the game the wheel lands on, in spin$/,
		);
		expect(() =>
			readShuffleGame({ phase: 'rate:writing', view: { ...round, current: null } }),
		).toThrow(/^game\.view\.current: expected the round in progress, in a round$/);
		expect(() => readShuffleGame({ phase: 'quiz:question', view: round })).toThrow(
			/^game\.view\.current\.game: expected the game the room’s phase names$/,
		);
		expect(() => readShuffleGame({ phase: 'rate:rating', view: round })).toThrow(
			/^game\.view\.current\.phase: expected the phase the room’s phase names$/,
		);
		expect(() =>
			readShuffleGame({ phase: 'standings', view: { ...standings, history: [] } }),
		).toThrow(/^game\.view\.history: expected the round just played, in standings$/);
		expect(() =>
			readShuffleGame({
				phase: 'game_over',
				view: { ...gameOver, history: [quizRound, { ...lastRound, points: { [a]: '20' } }] },
			}),
		).toThrow(/^game\.view\.history\[1\]\.points\.\*: expected a number$/);
	});

	it('narrows the view by its phase', () => {
		const spun = readShuffleGame({ phase: 'spin', view: skipped });
		if (spun?.phase !== 'spin') throw new Error('a spin view should read as one');
		const next: string = spun.view.next;
		const none: null = spun.view.current;
		expect([next, none, spun.view.skippedNow]).toEqual(['dilemma', null, 'quiz']);

		const played = readShuffleGame({ phase: 'rate:writing', view: round });
		if (played?.phase !== 'round') throw new Error('a round view should read as one');
		const phase: string = played.view.current.phase;
		const deadline: number | null = played.view.current.deadline;
		expect([played.view.current.game, phase, deadline]).toEqual(['rate', 'writing', 1767225650500]);

		const scored = readShuffleGame({ phase: 'standings', view: standings });
		if (scored?.phase !== 'standings') throw new Error('a standings view should read as one');
		expect(scored.view.history.at(-1)?.places[c]).toBe(1);
		expect(scored.view.history[0].game).toBe('quiz');

		const over: ShuffleGame | null = readShuffleGame({ phase: 'game_over', view: gameOver });
		if (over?.phase !== 'game_over') throw new Error('a game_over view should read as one');
		expect(over.view.endReason).toBe('completed');
		expect(over.view.tiebreak).toBe('stage_wins');
		expect(over.view.wins[a]).toBe(3);
	});

	it('leaves out fields it doesn’t know', () => {
		const game = readShuffleGame({
			phase: 'standings',
			view: {
				...standings,
				mood: 'wild',
				history: [quizRound, twentyOneRound, { ...rateRound, seconds: 90 }],
			},
		});
		expect(game?.view).toEqual(standings);
	});

	it('reads a phase this app doesn’t know as unknown, never as a failure', () => {
		const phases = [
			'intermission',
			'round',
			'writing',
			'',
			':',
			'rate:',
			':writing',
			'constructor',
		];
		for (const phase of phases) {
			expect(readShuffleGame({ phase, view: { anything: true } }), phase).toBeNull();
		}
	});
});
