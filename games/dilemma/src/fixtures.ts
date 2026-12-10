// Fake snapshots of every phase, as the server sends their views, for the game's tests: never
// imported by the game itself. Ana hosts, Beto plays on this screen, Caro and Dani play, and Zoe
// watches. It's the fourth of ten dilemmas, about food; Ana and Caro picked it before Beto did. The
// same game with the audience's seat at the table, as someone in the audience and everyone else see
// it.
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
import { AUDIENCE_SEAT, type DilemmaPhase } from '@partydita/protocol';
import type { en } from './texts/en';

export const ANA = 'p-ana';
export const BETO = 'p-beto';
export const CARO = 'p-caro';
export const DANI = 'p-dani';
export const ZOE = 'p-zoe';

/** When the pick closes, on the server's clock, which the tests' clock reads 0 on. */
export const CLOSES_AT = 45_000;

const food = { cat: 'food', catName: 'Food', options: ['Pizza forever', 'Tacos forever'] };

/** The fourth dilemma, while it's picked. */
const choose = {
	index: 3,
	total: 10,
	players: [ANA, BETO, CARO, DANI],
	scores: { [ANA]: 4, [BETO]: 3, [CARO]: 2, [DANI]: 1 },
	dilemma: food,
	closesAt: CLOSES_AT,
	picked: [ANA, CARO],
	result: null,
	history: null,
	winners: [],
	endReason: null,
	options: { pickSec: 15 },
};

/** Ana and Caro picked pizza, Beto tacos, and Dani nothing. */
const result = {
	picks: { [ANA]: 0, [BETO]: 1, [CARO]: 0, [DANI]: null },
	points: { [ANA]: 1, [BETO]: 0, [CARO]: 1, [DANI]: 0 },
	counts: [2, 1],
	shares: [67, 33],
	majority: 0,
};

const reveal = {
	...choose,
	picked: [ANA, CARO, BETO],
	result,
	scores: { [ANA]: 5, [BETO]: 3, [CARO]: 3, [DANI]: 1 },
};

/** Each phase's public view, as the server sends it. */
export const VIEWS = {
	choose,
	reveal,
	game_over: {
		...reveal,
		index: 9,
		history: [{ ...food, counts: [2, 1] }],
		scores: { [ANA]: 12, [BETO]: 9, [CARO]: 7, [DANI]: 4 },
		winners: [ANA],
		endReason: 'completed',
	},
} as const satisfies { readonly [Phase in DilemmaPhase]: object };

/**
 * Each phase's view with the audience's seat at the table, sat as the dilemma opened: it picked
 * pizza with Ana and Caro, each scoring 2.
 */
export const AUDIENCE_VIEWS = {
	choose: {
		...choose,
		players: [...choose.players, AUDIENCE_SEAT],
		scores: { ...choose.scores, [AUDIENCE_SEAT]: 3 },
	},
	reveal: {
		...reveal,
		players: [...reveal.players, AUDIENCE_SEAT],
		picked: [...reveal.picked, AUDIENCE_SEAT],
		result: {
			picks: { ...result.picks, [AUDIENCE_SEAT]: 0 },
			points: { ...result.points, [ANA]: 2, [CARO]: 2, [AUDIENCE_SEAT]: 2 },
			counts: [3, 1],
			shares: [75, 25],
			majority: 0,
		},
		scores: { ...reveal.scores, [ANA]: 6, [CARO]: 4, [AUDIENCE_SEAT]: 5 },
	},
	game_over: {
		...VIEWS.game_over,
		players: [...VIEWS.game_over.players, AUDIENCE_SEAT],
		scores: { ...VIEWS.game_over.scores, [AUDIENCE_SEAT]: 10 },
	},
} as const satisfies { readonly [Phase in DilemmaPhase]: object };

/**
 * The room's audience as everyone sees it: 37 in it, its top three, and its last closed vote, on
 * the dilemma `key`, 64% of it for pizza, unless told otherwise.
 */
export function crowdOf(change: Partial<GameCrowd> = {}): GameCrowd {
	return {
		count: 37,
		top: [
			{ id: 'p-val', name: 'Valentina', points: 14 },
			{ id: 'p-mati', name: 'Matías', points: 11 },
			{ id: 'p-sofi', name: 'Sofía', points: 9 },
		],
		last: { game: 'dilemma', key: '3', counts: [16, 9], value: 0 },
		...change,
	};
}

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
		view = VIEWS[phase as DilemmaPhase] ?? {},
		own = null,
		you = BETO,
		host = ANA,
		watching = false,
		live = true,
		step = 7,
		deadline = 60_000,
		seats = SEATS,
	}: {
		view?: unknown;
		/** The player's private view. */
		own?: unknown;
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
			view: AUDIENCE_VIEWS[phase as DilemmaPhase] ?? {},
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

/**
 * A context with the room fixed at `room`, whose actions are answered by `answer`, and game-kit's
 * memory on the device `kitMemory`, where given.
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
