// Fake snapshots of every phase, as the server sends their views, for the game's tests: never
// imported by the game itself. Ana hosts, Beto plays on this screen, Caro and Dani play, and Zoe
// watches. It's the fourth question of ten, on geography: read alone until `OPENS_AT`, then open
// until `CLOSES_AT`; Ana and Beto answered it. The same game with the audience's seat at the table,
// as someone in the audience and everyone else see it. And what the game's root hands a part drawn
// on its own.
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
import { AUDIENCE_SEAT, type QuizPhase } from '@partydita/protocol';
import type { Play } from './play';
import type { Reporting } from './report';
import type { en } from './texts/en';

export const ANA = 'p-ana';
export const BETO = 'p-beto';
export const CARO = 'p-caro';
export const DANI = 'p-dani';
export const ZOE = 'p-zoe';

/** When the question's options open, and when answering closes, on the server's clock. */
export const OPENS_AT = 1_762_520_004_200;
export const CLOSES_AT = OPENS_AT + 20_000;
/** When the phase closes, a moment after answering does, on the server's clock. */
export const DEADLINE = CLOSES_AT + 500;

const question = {
	cat: 'geography',
	catName: 'Geography',
	text: 'What is the capital of Australia?',
	options: ['Sydney', 'Canberra', 'Perth', 'Melbourne'],
	double: false,
};

const players = [ANA, BETO, CARO, DANI];

/** The question while it's read or open: who answered, never what. */
const open = {
	index: 3,
	total: 10,
	players,
	scores: { [ANA]: 1785, [BETO]: 1630, [CARO]: 880, [DANI]: 0 },
	right: { [ANA]: 2, [BETO]: 2, [CARO]: 1, [DANI]: 0 },
	question,
	opensAt: OPENS_AT,
	closesAt: CLOSES_AT,
	answered: [ANA, BETO],
	correct: null,
	result: null,
	history: null,
	winners: [],
	tiebreak: 'none',
	endReason: null,
	options: { answerSec: 20, speed: true, doubleLast: true },
};

/** Its reveal: Ana got it right, Beto didn't, and Caro and Dani gave no answer. */
const reveal = {
	...open,
	scores: { [ANA]: 2710, [BETO]: 1630, [CARO]: 880, [DANI]: 0 },
	right: { [ANA]: 3, [BETO]: 2, [CARO]: 1, [DANI]: 0 },
	correct: 1,
	result: {
		choices: { [ANA]: 1, [BETO]: 0, [CARO]: null, [DANI]: null },
		points: { [ANA]: 925, [BETO]: 0, [CARO]: 0, [DANI]: 0 },
	},
};

const past = { ...question, correct: 1 };

/** Each phase's public view, as the server sends it. */
export const VIEWS = {
	question: open,
	reveal,
	game_over: {
		...reveal,
		index: 9,
		scores: { [ANA]: 7420, [BETO]: 6100, [CARO]: 3300, [DANI]: 900 },
		right: { [ANA]: 8, [BETO]: 7, [CARO]: 4, [DANI]: 1 },
		history: Array.from({ length: 10 }, () => past),
		winners: [ANA],
		endReason: 'completed',
	},
} as const satisfies { readonly [Phase in QuizPhase]: object };

/**
 * Each phase's view with the audience's seat at the table, sat as the question opened: it answered
 * Canberra, the right one, with Ana, scoring 910.
 */
export const AUDIENCE_VIEWS = {
	question: {
		...open,
		players: [...players, AUDIENCE_SEAT],
		scores: { ...open.scores, [AUDIENCE_SEAT]: 1200 },
		right: { ...open.right, [AUDIENCE_SEAT]: 1 },
	},
	reveal: {
		...reveal,
		players: [...players, AUDIENCE_SEAT],
		scores: { ...reveal.scores, [AUDIENCE_SEAT]: 2110 },
		right: { ...reveal.right, [AUDIENCE_SEAT]: 2 },
		answered: [ANA, BETO, AUDIENCE_SEAT],
		result: {
			choices: { ...reveal.result.choices, [AUDIENCE_SEAT]: 1 },
			points: { ...reveal.result.points, [AUDIENCE_SEAT]: 910 },
		},
	},
	game_over: {
		...VIEWS.game_over,
		players: [...players, AUDIENCE_SEAT],
		scores: { ...VIEWS.game_over.scores, [AUDIENCE_SEAT]: 6400 },
		right: { ...VIEWS.game_over.right, [AUDIENCE_SEAT]: 7 },
	},
} as const satisfies { readonly [Phase in QuizPhase]: object };

/**
 * The room's audience as everyone sees it: 37 in it, its top three, and its last closed vote, on
 * the question `key`, 64% of it for Canberra, unless told otherwise.
 */
export function crowdOf(change: Partial<GameCrowd> = {}): GameCrowd {
	return {
		count: 37,
		top: [
			{ id: 'p-val', name: 'Valentina', points: 2850 },
			{ id: 'p-mati', name: 'Matías', points: 1900 },
			{ id: 'p-sofi', name: 'Sofía', points: 925 },
		],
		last: { game: 'quiz', key: '3', counts: [8, 16, 1, 0], value: 1 },
		...change,
	};
}

export const seat = (id: string, name: string): GameSeat => ({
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
		view = VIEWS[phase as QuizPhase] ?? {},
		you = BETO,
		host = ANA,
		watching = false,
		live = true,
		step = 7,
		deadline = DEADLINE,
		seats = SEATS,
		own = null,
	}: {
		view?: unknown;
		you?: string;
		host?: string | null;
		watching?: boolean;
		live?: boolean;
		step?: number;
		deadline?: number | null;
		seats?: readonly GameSeat[];
		/** The player's own private view, as the server sends it. */
		own?: unknown;
	} = {},
): GameSnapshot {
	return {
		phase,
		deadline,
		step,
		view,
		private: own,
		seats,
		you,
		host,
		watching,
		live,
		started: false,
	};
}

/**
 * The room as someone in the audience gets it, in `phase`: the audience's seat as theirs, at the
 * table, with no private view, and the room's audience as everyone sees it.
 */
export function audienceSnapshotOf(
	phase: string,
	options: Parameters<typeof snapshotOf>[1] = {},
	crowd: GameCrowd = crowdOf(),
): GameSnapshot {
	return {
		...snapshotOf(phase, {
			view: AUDIENCE_VIEWS[phase as QuizPhase] ?? {},
			you: AUDIENCE_SEAT,
			...options,
		}),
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

/** What the game's root hands a part drawn on its own: Beto's, in `t`'s language. */
export function playOf(t: GameTranslate<typeof en>): Play {
	const nameOf = (id: string): string => SEATS.find((seat) => seat.id === id)?.name ?? id;
	return {
		t,
		kit,
		clock: { now: () => OPENS_AT + 5_000 },
		you: BETO,
		seatOf: (id) => SEATS.find((seat) => seat.id === id),
		nameOf,
		labelOf: nameOf,
		send() {},
		vote() {},
		votedOn: () => null,
		claimBack: () => () => {},
	};
}

/** A screen's reports with nothing open, sent or thanked, but what `change` says. */
export function reportingOf(change: Partial<Reporting> = {}): Reporting {
	return {
		open: null,
		taken: [],
		busy: false,
		press() {},
		close() {},
		pick() {},
		...change,
	};
}

/**
 * A context with the room fixed at `room` and the server's clock at `now`, whose actions are
 * answered by `answer`, and game-kit's memory on the device `kitMemory`, where given.
 */
export function contextOf(
	room: GameSnapshot,
	t: GameTranslate<typeof en>,
	{
		now = OPENS_AT + 5_000,
		answer = () => new Promise(() => {}),
		kitMemory,
	}: {
		now?: number | null | undefined;
		answer?: GameContext['act'];
		kitMemory?: GameMemory;
	} = {},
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
		clock: { now: () => now },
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
