// Fake snapshots of every phase, as the server sends their views, for the game's tests: never
// imported by the game itself. Ana hosts, Beto plays on this screen, Caro and Dani play, and Zoe
// watches. In the first of two rounds, "Your boss is a perfect 10, but…", Beto's number is 7, and the
// second but, Ana's "claps when the plane lands", is on screen. Someone in the audience gets the
// audience's seat as theirs (`audienceOf`), which the view seats as one more guesser (`seatedView`).
import {
	FORGETFUL,
	type GameContext,
	type GameCrowd,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
	type KitTranslate,
} from '@partydita/game-kit';
import { AUDIENCE_SEAT, type RatePhase } from '@partydita/protocol';
import type { en } from './texts/en';

export const ANA = 'p-ana';
export const BETO = 'p-beto';
export const CARO = 'p-caro';
export const DANI = 'p-dani';
export const ZOE = 'p-zoe';

/** The server's time on the tests' clock. */
export const NOW = 1_000_000;

/** When the round's writing runs out, 30 s from now. */
export const WRITE_ENDS_AT = NOW + 30_000;

/** Beto's secret number this round. */
export const NUMBER = 7;

/** The round's first but, Caro's, revealed. */
const snores = {
	id: 0,
	text: 'snores like a tractor',
	by: CARO,
	target: 2,
	guesses: { [ANA]: 3, [BETO]: 2, [DANI]: 5 },
	average: 3.3,
	miss: 1.3,
	points: { [ANA]: 2, [BETO]: 3, [DANI]: 0 },
	writer: 2,
};

/** The second, Ana's, the one on screen. */
const claps = {
	id: 1,
	text: 'claps when the plane lands',
	by: ANA,
	target: 9,
	guesses: { [BETO]: 8, [CARO]: 9, [DANI]: 6 },
	average: 7.7,
	miss: 1.3,
	points: { [BETO]: 2, [CARO]: 3, [DANI]: 0 },
	writer: 2,
};

/** The second but's reveal. */
const reveal = {
	round: 1,
	totalRounds: 2,
	players: [ANA, BETO, CARO, DANI],
	scores: { [ANA]: 4, [BETO]: 5, [CARO]: 5, [DANI]: 0 },
	subject: 'Your boss',
	prompt: 'Your boss is a perfect 10, but…',
	writeEndsAt: WRITE_ENDS_AT,
	ready: [],
	index: 1,
	total: 4,
	current: { id: 1, text: claps.text },
	raters: [],
	guessers: 0,
	guessed: 0,
	rated: [snores, claps],
	result: null,
	winners: [],
	endReason: null,
	options: { writeSec: 45, rateSec: 15 },
};

const result = {
	round: 1,
	points: { [ANA]: 5, [BETO]: 6, [CARO]: 7, [DANI]: 1 },
	clear: [0, 1],
	missed: null,
};

/** Each phase's public view, as the server sends it. */
export const VIEWS = {
	writing: {
		...reveal,
		scores: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 },
		ready: [CARO, DANI],
		index: 0,
		total: 0,
		current: null,
		rated: [],
	},
	rating: {
		...reveal,
		scores: { [ANA]: 2, [BETO]: 3, [CARO]: 3, [DANI]: 0 },
		raters: [CARO],
		guessers: 3,
		guessed: 1,
		rated: [snores],
	},
	reveal,
	round_result: {
		...reveal,
		scores: result.points,
		ready: [CARO],
		index: 3,
		current: null,
		rated: [snores, claps, { ...snores, id: 2, by: BETO }, { ...snores, id: 3, by: DANI }],
		result,
	},
	game_over: {
		...reveal,
		round: 2,
		scores: { [ANA]: 9, [BETO]: 12, [CARO]: 11, [DANI]: 3 },
		index: 3,
		current: null,
		rated: [],
		result: { ...result, round: 2, clear: [], missed: 3 },
		winners: [BETO],
		endReason: 'completed',
	},
} as const satisfies { readonly [Phase in RatePhase]: object };

/** Beto's points in each phase's view. */
export const SCORES: { readonly [Phase in RatePhase]: number } = {
	writing: 0,
	rating: 3,
	reveal: 5,
	round_result: 6,
	game_over: 12,
};

/** The player's private view, by the phase it's of, for `round`. */
export const PRIVATE = {
	spectator: (round = 1) => ({ round, role: 'spectator' }),
	writing: (round = 1, target: number | null = NUMBER) => ({
		round,
		role: 'player',
		target,
		but: 'tips the waiter in coins',
		idea: 'always replies to emails at 3 a.m.',
		ideasLeft: 3,
	}),
	/** Of the but at `index`: someone else's, guessed 8. */
	rating: (index = 1, round = 1) => ({
		round,
		role: 'player',
		target: NUMBER,
		index,
		own: false,
		rating: 8,
	}),
	reveal: (round = 1) => ({ round, role: 'player', target: NUMBER }),
	over: (round = 1) => ({ round, role: 'player', target: null }),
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

/** The room as the game gets it: Beto's screen in `phase`, unless told otherwise. */
export function snapshotOf(
	phase: string,
	{
		view = VIEWS[phase as RatePhase] ?? {},
		own = null,
		you = BETO,
		host = ANA,
		watching = false,
		live = true,
		step = 7,
		deadline = NOW + 15_000,
		started = false,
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
		started?: boolean;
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
		started,
		...(inAudience === undefined ? {} : { inAudience }),
		...(crowd === undefined ? {} : { crowd }),
	};
}

/**
 * `phase`'s view with the audience's seat sitting as one more guesser, as the view seats it: last in
 * the players, with its points.
 */
export function seatedView(phase: RatePhase): object {
	const view = VIEWS[phase];
	return {
		...view,
		players: [...view.players, AUDIENCE_SEAT],
		scores: { ...view.scores, [AUDIENCE_SEAT]: 2 },
	};
}

/**
 * The room as someone in the audience gets it in `phase`: the audience's seat as theirs, sitting
 * unless the view says otherwise, with no private view, as Rate has none for the seat.
 */
export function audienceOf(
	phase: RatePhase,
	options: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot {
	return snapshotOf(phase, {
		view: seatedView(phase),
		you: AUDIENCE_SEAT,
		inAudience: true,
		...options,
	});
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
		clock: { now: () => NOW },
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
