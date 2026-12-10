// Fake snapshots of every phase, as the server sends their views, for the game's tests: never
// imported by the game itself. Ana hosts, Beto plays on this screen, Caro and Dani play, and Zoe
// watches. The second of five words is "POLAR BEAR", and it's Dani's turn, Ana's next. Where the
// room has an audience, its seat sat down with the word, and plays after Dani.
import {
	FORGETFUL,
	type GameContext,
	type GameCrowd,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
	type KitTranslate,
} from '@partydita/game-kit';
import { AUDIENCE_SEAT, type AudienceVote, type HiddenWordPhase } from '@partydita/protocol';
import type { en } from './texts/en';

export const ANA = 'p-ana';
export const BETO = 'p-beto';
export const CARO = 'p-caro';
export const DANI = 'p-dani';
export const ZOE = 'p-zoe';
export const WORD = 'POLAR BEAR';

const animals = { id: 'animals', name: 'Animals' };

/** The second word, a few turns in: Caro asked for an X that isn't there. */
const turn = {
	round: 2,
	totalRounds: 5,
	players: [ANA, BETO, CARO, DANI],
	order: [CARO, DANI, ANA, BETO],
	scores: { [ANA]: 4, [BETO]: 3, [CARO]: 2, [DANI]: 1 },
	category: animals,
	board: [null, 'O', null, 'A', 'R', ' ', null, 'E', 'A', 'R'],
	alphabet: 'abcdefghijklmnopqrstuvwxyz',
	guessed: ['a', 'e', 'r', 'o', 'x'],
	hits: ['a', 'e', 'r', 'o'],
	misses: 1,
	maxMisses: 9,
	wrongWords: [],
	turn: 7,
	turnOf: DANI,
	next: ANA,
	last: { kind: 'letter', by: CARO, letter: 'x', hits: 0 },
	ready: [],
	result: null,
	history: [{ word: 'GIRAFFE', outcome: 'guessed', by: ANA }],
	winners: [],
	endReason: null,
	options: { turnSec: 0 },
};

/** Beto risked the word and got it. */
const result = {
	round: 2,
	word: WORD,
	outcome: 'guessed',
	by: BETO,
	points: { [ANA]: 3, [BETO]: 6, [CARO]: 2, [DANI]: 1 },
};

const ended = {
	...turn,
	board: [...WORD],
	scores: { [ANA]: 4, [BETO]: 9, [CARO]: 2, [DANI]: 1 },
	turn: 8,
	turnOf: null,
	next: null,
	last: { kind: 'guess', by: BETO, text: WORD, right: true, points: 6 },
	result,
	history: [...turn.history, { word: WORD, outcome: 'guessed', by: BETO }],
};

/** Each phase's public view, as the server sends it. */
export const VIEWS = {
	turn,
	word_result: { ...ended, ready: [ANA] },
	game_over: {
		...ended,
		round: 5,
		result: { ...result, round: 5 },
		scores: { [ANA]: 12, [BETO]: 15, [CARO]: 6, [DANI]: 4 },
		winners: [BETO],
		endReason: 'completed',
	},
} as const satisfies { readonly [Phase in HiddenWordPhase]: object };

/** Dani's move on turn 7, as the next turn, Ana's, shows it. */
const movedOn = (change: object) => ({ ...turn, turn: 8, turnOf: ANA, next: BETO, ...change });

/** The turn's view after each kind of move Dani can make, and after none, as one who left. */
export const MOVES = {
	hit: movedOn({
		guessed: [...turn.guessed, 'p'],
		hits: [...turn.hits, 'p'],
		board: ['P', 'O', null, 'A', 'R', ' ', null, 'E', 'A', 'R'],
		scores: { ...turn.scores, [DANI]: 2 },
		last: { kind: 'letter', by: DANI, letter: 'p', hits: 1 },
	}),
	miss: movedOn({
		guessed: [...turn.guessed, 'z'],
		misses: 2,
		last: { kind: 'letter', by: DANI, letter: 'z', hits: 0 },
	}),
	wrongWord: movedOn({
		misses: 2,
		wrongWords: [{ by: DANI, text: 'SOLAR BEAR' }],
		last: { kind: 'guess', by: DANI, text: 'SOLAR BEAR', right: false, points: 0 },
	}),
	timeout: movedOn({ misses: 2, last: { kind: 'timeout', by: DANI } }),
	skipped: movedOn({}),
} as const;

const seat = (id: string, name: string): GameSeat => ({
	id,
	name,
	avatar: null,
	character: { body: 'pink', accessory: 'none', accent: 'pink' },
	bot: false,
	away: false,
});

export const SEATS: readonly GameSeat[] = [
	seat(ANA, 'Ana'),
	seat(BETO, 'Beto'),
	seat(CARO, 'Caro'),
	seat(DANI, 'Dani'),
];

/** A full table of twelve: the four, then eight more, names short and long among them. */
export const TWELVE_SEATS: readonly GameSeat[] = [
	...SEATS,
	seat('p-eli', 'Eli'),
	seat('p-fede', 'Fede'),
	seat('p-gabi', 'Gabriela'),
	seat('p-hugo', 'Hugo'),
	seat('p-isa', 'Isa'),
	seat('p-juan', 'Juan Bautista'),
	seat('p-kika', 'Kika'),
	seat('p-maxi', 'Maximiliano'),
];

const TWELVE = TWELVE_SEATS.map(({ id }) => id);

/** The same turn at a full table of twelve, Beto's, the seventh from Caro's, Isa's next. */
export const TWELVE_TURN = {
	...turn,
	players: TWELVE,
	order: [
		CARO,
		DANI,
		'p-eli',
		'p-fede',
		'p-gabi',
		'p-hugo',
		BETO,
		'p-isa',
		'p-juan',
		'p-kika',
		'p-maxi',
		ANA,
	],
	scores: Object.fromEntries(TWELVE.map((id, i) => [id, (i * 7) % 5])),
	turnOf: BETO,
	next: 'p-isa',
};

/** The room as the game gets it: Beto's screen in `phase`, unless told otherwise. */
export function snapshotOf(
	phase: string,
	{
		view = VIEWS[phase as HiddenWordPhase] ?? {},
		you = BETO,
		host = ANA,
		watching = false,
		live = true,
		step = 7,
		deadline = 60_000,
		seats = SEATS,
	}: {
		view?: unknown;
		you?: string;
		host?: string | null;
		watching?: boolean;
		live?: boolean;
		step?: number;
		deadline?: number | null;
		seats?: readonly GameSeat[];
	} = {},
): GameSnapshot {
	return {
		phase,
		deadline,
		step,
		view,
		private: null,
		seats,
		you,
		host,
		watching,
		live,
		started: false,
	};
}

/** The word with the audience's seat at the table, after Dani in its order. */
const seated = {
	...turn,
	players: [ANA, BETO, CARO, DANI, AUDIENCE_SEAT],
	order: [CARO, DANI, AUDIENCE_SEAT, ANA, BETO],
	scores: { ...turn.scores, [AUDIENCE_SEAT]: 0 },
};

/**
 * The audience's seat at the word: on its turn, after Dani asked for a Z that isn't there; on Ana's
 * turn after it, once the most voted letter, P, uncovered a tile; and at the word's result.
 */
export const AUDIENCE_VIEWS = {
	turn: {
		...seated,
		guessed: [...turn.guessed, 'z'],
		misses: 2,
		turn: 8,
		turnOf: AUDIENCE_SEAT,
		next: ANA,
		last: { kind: 'letter', by: DANI, letter: 'z', hits: 0 },
	},
	asked: {
		...seated,
		board: ['P', 'O', null, 'A', 'R', ' ', null, 'E', 'A', 'R'],
		guessed: [...turn.guessed, 'z', 'p'],
		hits: [...turn.hits, 'p'],
		misses: 2,
		scores: { ...seated.scores, [AUDIENCE_SEAT]: 1 },
		turn: 9,
		turnOf: ANA,
		next: BETO,
		last: { kind: 'letter', by: AUDIENCE_SEAT, letter: 'p', hits: 1 },
	},
	word_result: {
		...ended,
		players: seated.players,
		order: seated.order,
		scores: { ...ended.scores, [AUDIENCE_SEAT]: 1 },
		ready: [ANA],
		result: { ...result, points: { ...result.points, [AUDIENCE_SEAT]: 1 } },
	},
} as const;

/**
 * The audience's vote for the P the seat asked for on its turn, 8 of word 2, under that turn's key:
 * 2 of 3 voted it, 1 a Q.
 */
export const AUDIENCE_VOTE: AudienceVote = {
	game: 'hidden_word',
	key: '2:8',
	counts: [...'abcdefghijklmnopqrstuvwxyz'].map((letter) =>
		letter === 'p' ? 2 : letter === 'q' ? 1 : 0,
	),
	value: 'abcdefghijklmnopqrstuvwxyz'.indexOf('p'),
};

/** The room's audience as everyone sees it, with `last` its last closed vote. */
export const crowdOf = (last: AudienceVote | null = null): GameCrowd => ({
	count: 3,
	top: [],
	last,
});

/**
 * The room as someone in its audience gets it, in `phase`: the seat as them, and the room's audience
 * as `crowd` says.
 */
export function audienceSnapshotOf(
	phase: string,
	{
		view = AUDIENCE_VIEWS[phase as keyof typeof AUDIENCE_VIEWS] ?? VIEWS[phase as HiddenWordPhase],
		crowd = crowdOf(),
		live = true,
	}: { view?: unknown; crowd?: GameCrowd; live?: boolean } = {},
): GameSnapshot {
	return {
		...snapshotOf(phase, { view, you: AUDIENCE_SEAT, live }),
		inAudience: true,
		crowd,
	};
}

/** The game's texts in one language, as the app fills them in. */
export function translatorOf(
	texts: Readonly<Record<keyof typeof en, string>>,
): GameTranslate<typeof en> {
	return ((key: keyof typeof en, params?: Readonly<Record<string, string | number>>) =>
		texts[key].replace(/\{(\w+)\}/g, (whole, name: string) =>
			String(params?.[name] ?? whole),
		)) as GameTranslate<typeof en>;
}

/**
 * game-kit's texts as the tests read them: the key, then its values. The words are the app's, which
 * a game never imports.
 */
export const kit = ((key: string, params?: Readonly<Record<string, string | number>>) =>
	[key, ...Object.values(params ?? {})].join(' ')) as KitTranslate;

/** A context with the room fixed at `room`, whose actions are answered by `answer`. */
export function contextOf(
	room: GameSnapshot,
	t: GameTranslate<typeof en>,
	answer: GameContext['act'] = () => new Promise(() => {}),
): GameContext<typeof en> {
	const fixed = <Value>(value: Value) => ({
		subscribe(run: (value: Value) => void) {
			run(value);
			return () => {};
		},
		state: value,
	});
	return {
		room: fixed(room),
		act: answer,
		clock: { now: () => 0 },
		t,
		kit,
		strip: {
			...fixed({ shown: false, atTable: [] }),
			point() {},
			turn() {},
			react() {},
			moment: () => Promise.resolve(),
		},
		claimBack: () => () => {},
		claimHeight: () => () => {},
		sound: { load() {}, play() {} },
		memory: FORGETFUL,
	};
}
