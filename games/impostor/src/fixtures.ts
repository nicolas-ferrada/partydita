// Fake snapshots of every phase, as the server sends their views, for the game's tests: never
// imported by the game itself. Ana hosts, Beto plays on this screen, Caro and Dani play, and Zoe
// watches. The word is "apple", and only a civilian's private view has it until the round's result.
// Someone in the audience gets the audience's seat as theirs (`audienceOf`), which the view seats
// as a detective once it's in its scores (`seatedView`).
import {
	FORGETFUL,
	type GameContext,
	type GameCrowd,
	type GameMemory,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
	type KitTranslate,
} from '@partydita/game-kit';
import { AUDIENCE_SEAT, type ImpostorClue, type ImpostorPhase } from '@partydita/protocol';
import type { en } from './texts/en';

export const ANA = 'p-ana';
export const BETO = 'p-beto';
export const CARO = 'p-caro';
export const DANI = 'p-dani';
export const ZOE = 'p-zoe';
export const WORD = 'apple';

const fruits = { id: 'fruits_vegetables', name: 'Fruits & vegetables', emoji: '🍎' };

/** Round 2 of 3 as it starts: the same shape in every phase, each filling its own parts. */
const start = {
	round: 2,
	totalRounds: 3,
	players: [ANA, BETO, CARO, DANI],
	scores: { [ANA]: 1, [BETO]: 2, [CARO]: 0, [DANI]: 0 },
	category: fruits,
	order: [CARO, DANI, ANA, BETO],
	laps: 2,
	turn: 0,
	lap: 1,
	currentTurn: null,
	clues: [],
	acks: [ANA],
	ready: [],
	suspicions: {},
	voted: [],
	runoff: false,
	candidates: null,
	reveal: null,
	guess: null,
	result: null,
	history: [{ round: 1, word: 'banana', impostorId: CARO, outcome: 'escaped' }],
	winners: [],
	endReason: null,
	options: { hideWord: 'off', rounds: 3, region: '', timeScale: 1 },
};

export const CLUES: readonly ImpostorClue[] = [
	{ by: CARO, lap: 1, turn: 0, text: 'red' },
	{ by: DANI, lap: 1, turn: 1, text: 'crunchy' },
	{ by: ANA, lap: 1, turn: 2, text: null, missed: 'timeout' },
	{ by: BETO, lap: 1, turn: 3, text: 'pie filling' },
];

const ballot = {
	runoff: false,
	votes: { [ANA]: DANI, [BETO]: DANI, [CARO]: ANA, [DANI]: ANA },
	tally: { [DANI]: 2, [ANA]: 2 },
	accusedId: null,
	tiedIds: [ANA, DANI],
	accusedIsImpostor: null,
};

const runoffBallot = {
	runoff: true,
	votes: { [ANA]: DANI, [BETO]: DANI, [CARO]: DANI },
	tally: { [DANI]: 3 },
	accusedId: DANI,
	tiedIds: [],
	accusedIsImpostor: true,
};

const result = {
	word: WORD,
	impostorId: DANI,
	outcome: 'caught',
	points: { [ANA]: 2, [BETO]: 2, [CARO]: 2 },
	guess: 'pear',
};

const voting = { ...start, acks: start.players, clues: CLUES, turn: 8, lap: 3 };

/** Each phase's public view, as the server sends it. */
export const VIEWS: { readonly [Phase in ImpostorPhase]: object } = {
	role_reveal: start,
	clues: { ...start, acks: start.players, clues: CLUES.slice(0, 3), turn: 3, currentTurn: BETO },
	discussion: { ...voting, ready: [ANA], suspicions: { [ANA]: DANI, [CARO]: DANI } },
	vote: { ...voting, voted: [ANA, CARO] },
	vote_result: { ...voting, reveal: ballot },
	impostor_guess: {
		...voting,
		runoff: true,
		candidates: [ANA, DANI],
		reveal: runoffBallot,
		guess: {
			impostorId: DANI,
			options: ['pear', WORD, 'plum', 'kiwi'],
			attemptsLeft: 1,
			tried: [0],
		},
	},
	round_result: { ...voting, reveal: runoffBallot, result },
	game_over: {
		...voting,
		round: 3,
		reveal: runoffBallot,
		result: { ...result, outcome: 'escaped', points: { [DANI]: 3 } },
		scores: { [ANA]: 5, [BETO]: 4, [CARO]: 5, [DANI]: 3, [AUDIENCE_SEAT]: 1 },
		winners: [ANA, CARO],
		endReason: 'completed',
	},
};

/** The phases where a seated player's private view still holds their card. */
export const SEATED_PHASES: readonly ImpostorPhase[] = [
	'role_reveal',
	'clues',
	'discussion',
	'vote',
	'vote_result',
	'impostor_guess',
];

/** The player's private view, by their part this round. */
export const PRIVATE = {
	civilian: (round = 2, myVote: string | null = null) => ({
		round,
		role: 'civilian',
		category: fruits,
		word: WORD,
		myVote,
	}),
	impostor: (round = 2, myVote: string | null = null) => ({
		round,
		role: 'impostor',
		category: fruits,
		word: null,
		myVote,
	}),
	spectator: (round = 2) => ({ round, role: 'spectator' }),
};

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
// Turns from Caro on, Beto's the seventh.
const TWELVE_ORDER = [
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
];
const TWELVE_WORDS = [
	'red',
	'crunchy',
	null,
	'pie filling',
	'tree',
	'orchard',
	'round',
	'green or red',
	'juice',
	'teacher’s gift',
	'cider',
	'core',
];
/** Each one's clue in the first lap, in their turn's order, one of them missed. */
const twelveClues = (count: number): readonly ImpostorClue[] =>
	TWELVE_ORDER.slice(0, count).map((by, turn) => {
		const text = TWELVE_WORDS[turn] ?? null;
		return { by, lap: 1, turn, text, ...(text === null ? { missed: 'timeout' as const } : {}) };
	});
const twelveScores = Object.fromEntries(TWELVE.map((id, i) => [id, (i * 7) % 5]));

/** A table of twelve, in the phases where how many sit there changes the screen most. */
export const TWELVE_VIEWS = {
	clues: {
		...start,
		players: TWELVE,
		scores: twelveScores,
		order: TWELVE_ORDER,
		laps: 1,
		acks: TWELVE,
		clues: twelveClues(TWELVE_ORDER.indexOf(BETO)),
		turn: TWELVE_ORDER.indexOf(BETO),
		currentTurn: BETO,
	},
	discussion: {
		...start,
		players: TWELVE,
		scores: twelveScores,
		order: TWELVE_ORDER,
		laps: 1,
		acks: TWELVE,
		clues: twelveClues(TWELVE.length),
		turn: TWELVE.length,
		lap: 2,
		ready: TWELVE.slice(5),
		suspicions: { [ANA]: DANI, [CARO]: DANI, 'p-eli': 'p-maxi', 'p-kika': ANA },
	},
	vote: {
		...start,
		players: TWELVE,
		scores: twelveScores,
		order: TWELVE_ORDER,
		laps: 1,
		acks: TWELVE,
		clues: twelveClues(TWELVE.length),
		turn: TWELVE.length,
		lap: 2,
		voted: TWELVE.filter((_, i) => i % 3 !== 1),
	},
	vote_result: {
		...start,
		players: TWELVE,
		scores: twelveScores,
		order: TWELVE_ORDER,
		laps: 1,
		acks: TWELVE,
		clues: twelveClues(TWELVE.length),
		turn: TWELVE.length,
		lap: 2,
		reveal: {
			runoff: false,
			votes: Object.fromEntries(
				TWELVE.map((id, i) => [id, id === DANI ? ANA : i % 4 ? DANI : 'p-maxi']),
			),
			tally: { [DANI]: 8, 'p-maxi': 3, [ANA]: 1 },
			accusedId: DANI,
			tiedIds: [],
			accusedIsImpostor: true,
		},
	},
	round_result: {
		...start,
		players: TWELVE,
		scores: Object.fromEntries(
			TWELVE.map((id) => [id, (twelveScores[id] ?? 0) + Number(id !== DANI)]),
		),
		order: TWELVE_ORDER,
		laps: 1,
		acks: TWELVE,
		clues: twelveClues(TWELVE.length),
		turn: TWELVE.length,
		lap: 2,
		result: {
			...result,
			points: Object.fromEntries(TWELVE.filter((id) => id !== DANI).map((id) => [id, 1])),
		},
	},
} as const satisfies { readonly [Phase in ImpostorPhase]?: object };

/** The room as the game gets it: Beto's screen in `phase`, unless told otherwise. */
export function snapshotOf(
	phase: string,
	{
		view = VIEWS[phase as ImpostorPhase] ?? {},
		own = null,
		you = BETO,
		host = ANA,
		watching = false,
		live = true,
		step = 7,
		deadline = 60_000,
		inAudience,
		crowd,
	}: {
		view?: unknown;
		own?: unknown;
		you?: string;
		host?: string | null;
		watching?: boolean;
		live?: boolean;
		step?: number;
		deadline?: number | null;
		inAudience?: boolean;
		crowd?: GameCrowd;
	} = {},
): GameSnapshot {
	return {
		phase,
		deadline,
		step,
		view,
		private: own,
		seats: SEATS,
		you,
		host,
		watching,
		live,
		started: false,
		...(inAudience === undefined ? {} : { inAudience }),
		...(crowd === undefined ? {} : { crowd }),
	};
}

/** `phase`'s view with the audience's seat sitting, as the view seats it: in the scores. */
export function seatedView(phase: ImpostorPhase): object {
	const view = VIEWS[phase] as { readonly scores: Readonly<Record<string, number>> };
	return { ...view, scores: { [AUDIENCE_SEAT]: 1, ...view.scores } };
}

/**
 * The room as someone in the audience gets it in `phase`: the audience's seat as theirs, sitting
 * unless the view says otherwise, with no private view, as the Impostor has none for the seat.
 */
export function audienceOf(
	phase: ImpostorPhase,
	options: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot {
	return snapshotOf(phase, {
		view: seatedView(phase),
		you: AUDIENCE_SEAT,
		inAudience: true,
		...options,
	});
}

/** The game's texts in a language, as the app fills them in. */
export function translatorOf(
	texts: Readonly<Record<keyof typeof en, string>>,
): GameTranslate<typeof en> {
	return ((key: keyof typeof en, params?: Readonly<Record<string, string | number>>) =>
		texts[key].replace(/\{(\w+)\}/g, (whole, name: string) =>
			String(params?.[name] ?? whole),
		)) as GameTranslate<typeof en>;
}

/** The game's texts in English, as the app fills them in. */
export const englishOf = (texts: typeof en): GameTranslate<typeof en> => translatorOf(texts);

/**
 * game-kit's texts as the tests read them: the key, then its values. The words are the app's, which
 * a game never imports.
 */
export const kit = ((key: string, params?: Readonly<Record<string, string | number>>) =>
	[key, ...Object.values(params ?? {})].join(' ')) as KitTranslate;

/**
 * A context with the room fixed at `room`, whose actions are recorded and answered by `answer`, and
 * game-kit's memory on the device `kitMemory`, where given.
 */
export function contextOf(
	room: GameSnapshot,
	t: GameTranslate<typeof en>,
	answer: GameContext['act'] = () => new Promise(() => {}),
	kitMemory?: GameMemory,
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
		...(kitMemory === undefined ? {} : { kitMemory }),
	};
}
