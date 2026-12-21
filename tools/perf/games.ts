// Every game as the room runs it for the check, in one phase where its screen is busy, with every
// one of the room's members at the table: its public view and the player's private one, as the
// server sends them, at the server's time `now`. Only the shapes matter, so the words are made up.

/** A game as the room's view carries it, and the player's private view of it. */
export interface GameRun {
	readonly id: string;
	readonly phase: string;
	/** When the phase closes, on the server's clock. */
	readonly deadline: number;
	readonly view: unknown;
	readonly own: unknown;
}

/** Builds a game's run for `players`, the first of them the player, at the server's time `now`. */
export type GameOf = (players: readonly string[], now: number) => GameRun;

const MINUTE = 60_000;

const each = <T>(players: readonly string[], value: (index: number) => T): Record<string, T> =>
	Object.fromEntries(players.map((id, index) => [id, value(index)]));

const pairs = (players: readonly string[]): string[][] =>
	Array.from({ length: Math.ceil(players.length / 2) }, (_, i) => players.slice(i * 2, i * 2 + 2));

const CARDS = ['KD', '9S', 'AH', '5C', 'QS', '7D', '2C', 'JH', '10S', '3D', '8C', '4H'];

/** Every game the app has, by its id. */
export const GAMES: Readonly<Record<string, GameOf>> = {
	impostor: (players, now) => ({
		id: 'impostor',
		phase: 'clues',
		deadline: now + MINUTE,
		view: {
			round: 1,
			totalRounds: 3,
			players,
			scores: each(players, () => 0),
			category: { id: 'fruits_vegetables', name: 'Fruits & vegetables', emoji: '🍎' },
			order: players,
			laps: 2,
			turn: 0,
			lap: 1,
			currentTurn: players[1] ?? null,
			clues: [],
			acks: players,
			ready: [],
			suspicions: {},
			voted: [],
			runoff: false,
			candidates: null,
			reveal: null,
			guess: null,
			result: null,
			history: [],
			winners: [],
			endReason: null,
			options: { hideWord: 'off', rounds: 3, region: '', timeScale: 1 },
		},
		own: {
			round: 1,
			role: 'civilian',
			category: { id: 'fruits_vegetables', name: 'Fruits & vegetables', emoji: '🍎' },
			word: 'apple',
			myVote: null,
		},
	}),
	tutti_frutti: (players, now) => ({
		id: 'tutti_frutti',
		phase: 'writing',
		deadline: now + MINUTE,
		view: {
			round: 1,
			totalRounds: 3,
			players,
			scores: each(players, () => 0),
			unique: {},
			letter: 'M',
			categories: [
				{ id: 'animal', name: 'Animal' },
				{ id: 'color', name: 'Color' },
				{ id: 'country', name: 'Country' },
				{ id: 'famous', name: 'Famous person', hint: 'real or fictional' },
				{ id: 'fruit', name: 'Fruit' },
			],
			candidates: null,
			drawn: null,
			articles: ['the', 'a', 'an'],
			inputOpensAt: now,
			writeEndsAt: now + MINUTE,
			bastaBy: null,
			closingAt: null,
			closedBy: null,
			review: null,
			reviewIndex: 0,
			ready: [],
			result: null,
			winners: [],
			tiebreak: 'none',
			endReason: null,
			options: { bastaMode: 'full', bonus: true, responsibleBasta: true },
			audience: false,
		},
		own: { round: 1, role: 'player', answers: {} },
	}),
	rate: (players, now) => ({
		id: 'rate',
		phase: 'writing',
		deadline: now + MINUTE,
		view: {
			round: 1,
			totalRounds: 2,
			players,
			scores: each(players, () => 0),
			subject: 'Your boss',
			prompt: 'Your boss is a perfect 10, but…',
			writeEndsAt: now + MINUTE,
			ready: players.slice(1, 4),
			index: 0,
			total: 0,
			current: null,
			raters: [],
			guessers: 0,
			guessed: 0,
			rated: [],
			result: null,
			winners: [],
			endReason: null,
			options: { writeSec: 45, rateSec: 15 },
		},
		own: {
			round: 1,
			role: 'player',
			target: 7,
			but: 'tips the waiter in coins',
			idea: 'always replies to emails at 3 a.m.',
			ideasLeft: 3,
		},
	}),
	dilemma: (players, now) => ({
		id: 'dilemma',
		phase: 'choose',
		deadline: now + MINUTE,
		view: {
			index: 0,
			total: 10,
			players,
			scores: each(players, () => 0),
			dilemma: { cat: 'food', catName: 'Food', options: ['Pizza forever', 'Tacos forever'] },
			closesAt: now + MINUTE,
			picked: players.slice(1, 4),
			result: null,
			history: null,
			winners: [],
			endReason: null,
			options: { pickSec: 15 },
		},
		own: { index: 0, role: 'player', choice: null },
	}),
	hidden_word: (players, now) => ({
		id: 'hidden_word',
		phase: 'turn',
		deadline: now + MINUTE,
		view: {
			round: 1,
			totalRounds: 5,
			players,
			order: players,
			scores: each(players, () => 0),
			category: { id: 'animals', name: 'Animals' },
			board: [null, 'O', null, 'A', 'R', ' ', null, 'E', 'A', 'R'],
			alphabet: 'abcdefghijklmnopqrstuvwxyz',
			guessed: ['a', 'e', 'r', 'o'],
			hits: ['a', 'e', 'r', 'o'],
			misses: 0,
			maxMisses: 9,
			wrongWords: [],
			turn: 4,
			turnOf: players[1] ?? null,
			next: players[2] ?? null,
			last: { kind: 'letter', by: players[0], letter: 'o', hits: 1 },
			ready: [],
			result: null,
			history: [],
			winners: [],
			endReason: null,
			options: { turnSec: 0 },
		},
		own: null,
	}),
	quiz: (players, now) => ({
		id: 'quiz',
		phase: 'question',
		deadline: now + MINUTE,
		view: {
			index: 0,
			total: 10,
			players,
			scores: each(players, () => 0),
			right: each(players, () => 0),
			question: {
				cat: 'geography',
				catName: 'Geography',
				text: 'What is the capital of Australia?',
				options: ['Sydney', 'Canberra', 'Perth', 'Melbourne'],
				double: false,
			},
			opensAt: now,
			closesAt: now + MINUTE,
			answered: players.slice(1, 4),
			correct: null,
			result: null,
			history: null,
			winners: [],
			tiebreak: 'none',
			endReason: null,
			options: { answerSec: 20, speed: true, doubleLast: true },
		},
		own: { index: 0, role: 'player', choice: null },
	}),
	twenty_one: (players, now) => ({
		id: 'twenty_one',
		phase: 'play',
		deadline: now + MINUTE,
		view: {
			rules: 'v2',
			hand: 1,
			totalHands: 10,
			players,
			scores: each(players, () => 0),
			wins: each(players, () => 0),
			hands: each(players, (index) => ({
				cards: [CARDS[index % CARDS.length]],
				hidden: 1,
				done: false,
			})),
			tables: pairs(players),
			dealtAt: now,
			playEndsAt: now + MINUTE,
			revealAt: now - MINUTE,
			result: null,
			winners: [],
			tiebreak: 'none',
			endReason: null,
			double: false,
			options: { decideSec: 20 },
		},
		own: { hand: 1, cards: [CARDS[0], '7D'], done: false },
	}),
	doodle_chain: (players, now) => ({
		id: 'doodle_chain',
		phase: 'draw',
		deadline: now + MINUTE,
		// Halfway through the first drawing turn, half the table done.
		view: {
			turn: 1,
			turns: Math.min(players.length, 6),
			seats: players,
			players,
			startedAt: now - 45_000,
			endsAt: now + 45_000,
			delivered: players.slice(1, Math.ceil(players.length / 2)),
			albums: [],
			reveal: null,
			pace: { text: 3000, drawing: 3000, hold: 1500 },
			likes: [],
			scores: null,
			winners: [],
			endReason: null,
			options: { timeScale: 1 },
		},
		own: {
			role: 'player',
			turn: 1,
			chain: players.length - 1,
			prev: { kind: 'text', text: 'A cat riding a bicycle' },
		},
	}),
	shuffle: (players, now) => ({
		id: 'shuffle',
		phase: 'spin',
		deadline: now + MINUTE,
		view: {
			stage: 1,
			stages: 5,
			double: false,
			pool: [
				'impostor',
				'tutti_frutti',
				'rate',
				'dilemma',
				'hidden_word',
				'quiz',
				'twenty_one',
				'doodle_chain',
				'cambio',
			],
			players,
			scores: each(players, () => 0),
			wins: each(players, () => 0),
			next: 'quiz',
			spinAt: now,
			skippedNow: null,
			current: null,
			history: [],
			winners: [],
			tiebreak: 'none',
			endReason: null,
		},
		own: null,
	}),
	awards: (players, now) => ({
		id: 'awards',
		phase: 'award',
		deadline: now + MINUTE,
		view: {
			since: now - 60 * MINUTE,
			played: 7,
			total: 8,
			names: each(players, (index) => `Player ${index + 1}`),
			awards: null,
			table: null,
			highlight: null,
			index: 3,
			award: { id: 'telepath', game: 'rate', winners: players.slice(1, 2), value: 4 },
			shownAt: now,
			revealAt: now + 2_500,
		},
		own: null,
	}),
	cambio: (players, now) => ({
		id: 'cambio',
		phase: 'playing',
		deadline: now + MINUTE,
		// Half a second into the block's first microgame's order, which every device plays on its own.
		view: {
			sim: 8,
			mode: 'last',
			players,
			maxHearts: 4,
			block: 2,
			otra: 0,
			seed: 2860486313,
			list: ['cuerda', 'infla', 'carril', 'infla'],
			first: 5,
			speed: 11,
			level: 1,
			sudden: false,
			startsAt: now - 500,
			in: players,
			hearts: each(players, (index) => 4 - (index % 4)),
			shared: null,
			results: each(players, () => [null, null, null, null]),
			extra: each(players, () => [null, null, null, null]),
			out: {},
			passed: each(players, () => 4),
			points: each(players, () => 0),
			together: 0,
			pairScore: 0,
			record: 0,
			newRecord: false,
			last: null,
			scores: {},
			winners: [],
			endReason: null,
		},
		own: { block: 2, results: [null, null, null, null] },
	}),
};

/** Everyone's totals at a game's end: everyone scored, the player most. */
const finals = (players: readonly string[]): Record<string, number> =>
	each(players, (index) => (players.length - index) * 3);

/**
 * Each game's end, as its busy phase ends in the room: everyone scored, the player won, and the
 * last of what the phase showed is done, as the server leaves it.
 */
const over =
	(id: string, ending: (players: readonly string[], now: number) => object, phase = 'game_over') =>
	(players: readonly string[], now: number): GameRun => {
		const run = GAMES[id]?.(players, now);
		if (!run) throw new Error(`No game ${id}`);
		return {
			...run,
			phase,
			deadline: now + MINUTE,
			view: { ...(run.view as object), ...ending(players, now) },
		};
	};

/** The end of a game's run, as each game's own end shows it. */
const ended = (players: readonly string[]) => ({
	scores: finals(players),
	winners: players.slice(0, 1),
	endReason: 'completed',
});

/** Every game's end, by its id: the phase each game's run ends in, five times over in the soak. */
export const GAME_OVERS: Readonly<Record<string, GameOf>> = {
	impostor: over('impostor', (players) => ({
		...ended(players),
		currentTurn: null,
		result: {
			word: 'apple',
			impostorId: players[1] ?? '',
			outcome: 'caught',
			points: each(players, () => 1),
		},
	})),
	tutti_frutti: over('tutti_frutti', ended),
	rate: over('rate', ended),
	dilemma: over('dilemma', (players) => ({ ...ended(players), history: [] })),
	hidden_word: over('hidden_word', ended),
	quiz: over('quiz', (players) => ({ ...ended(players), history: [] })),
	twenty_one: over('twenty_one', ended),
	doodle_chain: over('doodle_chain', (players) => ({
		...ended(players),
		startedAt: null,
		endsAt: null,
		delivered: [],
	})),
	shuffle: over('shuffle', ended),
	awards: over(
		'awards',
		(players) => ({
			award: null,
			awards: [{ id: 'mvp', game: null, winners: players.slice(0, 1), value: 52 }],
			table: players.map((id, index) => ({
				id,
				played: 7,
				points: (players.length - index) * 3,
				wins: index === 0 ? 4 : 0,
				awards: index === 0 ? ['mvp'] : [],
			})),
		}),
		'table',
	),
	cambio: over('cambio', ended),
};
