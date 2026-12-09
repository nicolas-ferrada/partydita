// Fake snapshots of every phase, as the server sends their views, for the game's tests: never
// imported by the game itself. Ana hosts, Beto plays on this screen, Caro and Dani play, and Zoe
// watches. It's the third of ten hands: Beto plays against Ana, and Caro against Dani, and where the
// audience's seat is dealt in, it plays at Caro and Dani's table. A smaller room, of two or three, is
// Beto's table alone, and a fuller one, of five or nine, seats Beto against Ana and Caro, and everyone
// else two to a table.
import {
	FORGETFUL,
	type GameContext,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
	type KitTranslate,
} from '@partydita/game-kit';
import { AUDIENCE_SEAT, type TwentyOnePhase } from '@partydita/protocol';
import type { en } from './texts/en';

export const ANA = 'p-ana';
export const BETO = 'p-beto';
export const CARO = 'p-caro';
export const DANI = 'p-dani';
export const ZOE = 'p-zoe';

/** When playing the hand closes, on the server's clock, which the tests' clock reads 0 on. */
export const PLAY_ENDS_AT = 21_000;

/** The phase's deadline, unless a test says otherwise: later than the hand's clock in `play`. */
export const DEADLINE = 60_000;

/**
 * The third hand, while it's played: everyone sees each hand's first card. Beto and Dani hit once,
 * and Caro stood.
 */
const play = {
	rules: 'v2',
	hand: 3,
	totalHands: 10,
	players: [ANA, BETO, CARO, DANI],
	scores: { [ANA]: 2, [BETO]: 1, [CARO]: 1, [DANI]: 0 },
	wins: { [ANA]: 2, [BETO]: 1, [CARO]: 1, [DANI]: 0 },
	hands: {
		[ANA]: { cards: ['KD'], hidden: 1, done: false },
		[BETO]: { cards: ['9S'], hidden: 2, done: false },
		[CARO]: { cards: ['AH'], hidden: 1, done: true },
		[DANI]: { cards: ['5C'], hidden: 2, done: false },
	},
	tables: [
		[ANA, BETO],
		[CARO, DANI],
	],
	dealtAt: 0,
	playEndsAt: PLAY_ENDS_AT,
	revealAt: -30_000,
	result: null,
	winners: [],
	tiebreak: 'none',
	endReason: null,
	double: false,
	options: { decideSec: 20 },
};

/** The third hand settled: Beto's 20 beat Ana's 19, and Caro's 17 stood as Dani went over. */
const result = {
	...play,
	scores: { [ANA]: 2, [BETO]: 2, [CARO]: 2, [DANI]: 0 },
	wins: { [ANA]: 2, [BETO]: 2, [CARO]: 2, [DANI]: 0 },
	hands: {
		[ANA]: { cards: ['KD', '9H'], done: true },
		[BETO]: { cards: ['9S', '7D', '4H'], done: true },
		[CARO]: { cards: ['AH', '6S'], done: true },
		[DANI]: { cards: ['5C', '10S', '9D'], done: false },
	},
	revealAt: 20_000,
	result: {
		outcomes: {
			[ANA]: { outcome: 'lose', points: 0 },
			[BETO]: { outcome: 'win', points: 1 },
			[CARO]: { outcome: 'win', points: 1 },
			[DANI]: { outcome: 'bust', points: 0 },
		},
	},
};

/** Each phase's public view, as the server sends it. */
export const VIEWS = {
	play,
	result,
	game_over: {
		...result,
		hand: 10,
		scores: { [ANA]: 6, [BETO]: 5, [CARO]: 3, [DANI]: 2 },
		wins: { [ANA]: 5, [BETO]: 4, [CARO]: 3, [DANI]: 2 },
		winners: [ANA],
		endReason: 'completed',
	},
} as const satisfies { readonly [Phase in TwentyOnePhase]: object };

/**
 * The third hand with the audience's seat dealt in, at Caro and Dani's table, as it's played and
 * as it settles: it hit once, and stood on 16, which Caro's 17 beat.
 */
export const AUDIENCE_VIEWS = {
	play: {
		...play,
		players: [...play.players, AUDIENCE_SEAT],
		scores: { ...play.scores, [AUDIENCE_SEAT]: 1 },
		wins: { ...play.wins, [AUDIENCE_SEAT]: 1 },
		hands: { ...play.hands, [AUDIENCE_SEAT]: { cards: ['QS'], hidden: 2, done: false } },
		tables: [
			[ANA, BETO],
			[CARO, DANI, AUDIENCE_SEAT],
		],
	},
	result: {
		...result,
		players: [...result.players, AUDIENCE_SEAT],
		scores: { ...result.scores, [AUDIENCE_SEAT]: 1 },
		wins: { ...result.wins, [AUDIENCE_SEAT]: 1 },
		hands: { ...result.hands, [AUDIENCE_SEAT]: { cards: ['QS', '4H', '2C'], done: true } },
		tables: [
			[ANA, BETO],
			[CARO, DANI, AUDIENCE_SEAT],
		],
		result: {
			outcomes: { ...result.result.outcomes, [AUDIENCE_SEAT]: { outcome: 'lose', points: 0 } },
		},
	},
} as const;

/** The audience's seat's own cards in the third hand, which only the audience gets: 16 so far. */
export const AUDIENCE_OWN = { hand: 3, cards: ['QS', '4H', '2C'], done: false } as const;

/** Beto's own cards in the third hand, which only his screen gets: a nine, a seven and a four. */
export const OWN = { hand: 3, cards: ['9S', '7D', '4H'], done: false } as const;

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

export const ELI = 'p-eli';
export const FER = 'p-fer';
export const GUS = 'p-gus';
export const HUGO = 'p-hugo';
export const IVAN = 'p-ivan';

/**
 * Everyone a fuller room seats, in the room's order, in the third hand: their name; their first
 * card, how many lie face down after it and whether they stood, as the table sees their hand while
 * it's played; their cards once it settled, how it ended and the points it gave; and their points
 * before it. Beto's own cards are his `OWN`.
 */
const CROWD = [
	[ANA, 'Ana', 'KD', 1, false, ['KD', '9H'], 'lose', 0, 2],
	[BETO, 'Beto', '9S', 2, false, ['9S', '7D', '4H'], 'win', 1, 2],
	[CARO, 'Caro', '4D', 2, true, ['4D', '10C', '9D'], 'bust', 0, 1],
	[DANI, 'Dani', '5C', 2, false, ['5C', '10S', '2D'], 'lose', 0, 1],
	[ELI, 'Eli', 'QH', 1, true, ['QH', '8D'], 'win', 1, 2],
	[FER, 'Fer', '8S', 1, true, ['8S', '9C'], 'push', 1, 1],
	[GUS, 'Gus', '7H', 2, false, ['7H', '3S', '7C'], 'push', 1, 2],
	[HUGO, 'Hugo', '6D', 2, true, ['6D', '8H', 'QS'], 'bust', 0, 0],
	[IVAN, 'Ivan', 'JC', 2, false, ['JC', '5S', '8C'], 'bust', 0, 1],
] as const;

type Crowded = (typeof CROWD)[number];

/**
 * The third hand with `tables` seated, while it's played and once it settled, and who sits at it,
 * in the room's order.
 */
function crowdedOf(tables: readonly (readonly string[])[]) {
	const crowd = CROWD.filter(([id]) => tables.some((table) => table.includes(id)));
	const each = <Value>(value: (seat: Crowded) => Value): Record<string, Value> =>
		Object.fromEntries(crowd.map((seat) => [seat[0], value(seat)]));
	const before = each((seat) => seat[8]);
	const after = each((seat) => seat[8] + seat[7]);
	const players = crowd.map(([id]) => id);
	return {
		play: {
			...play,
			players,
			scores: before,
			wins: before,
			hands: each(([, , first, hidden, done]) => ({ cards: [first], hidden, done })),
			tables,
		},
		result: {
			...result,
			players,
			scores: after,
			wins: after,
			hands: each((seat) => ({ cards: seat[5], done: true })),
			tables,
			result: { outcomes: each((seat) => ({ outcome: seat[6], points: seat[7] })) },
		},
		seats: crowd.map(([id, name]) => seat(id, name)),
	};
}

/** Two at the table: Beto against Ana, alone at the game. */
export const TWO = crowdedOf([[ANA, BETO]]);

/** Three at the table: Beto against Ana and Caro, alone at the game. */
export const THREE = crowdedOf([[ANA, BETO, CARO]]);

/** Five at the table: Beto against Ana and Caro, and Dani against Eli. */
export const FIVE = crowdedOf([
	[ANA, BETO, CARO],
	[DANI, ELI],
]);

/**
 * Nine at the table: Beto against Ana and Caro, Dani against Eli, Fer against Gus and Hugo against
 * Ivan. Once it settled, Beto won his table with 20, Eli hers with 18, Fer and Gus tied with 17, and
 * Hugo and Ivan both went over.
 */
export const NINE = crowdedOf([
	[ANA, BETO, CARO],
	[DANI, ELI],
	[FER, GUS],
	[HUGO, IVAN],
]);

/**
 * The room of five's hand, dealt to everyone but Beto, who came in after the deal and watches it:
 * Ana plays against Caro, and once it settled, her 19 beat Caro's bust.
 */
export const FIVE_WATCHED = (() => {
	const without = <Value>(record: Readonly<Record<string, Value>>): Record<string, Value> =>
		Object.fromEntries(Object.entries(record).filter(([id]) => id !== BETO));
	const tables = FIVE.play.tables.map((table) => table.filter((id) => id !== BETO));
	const scores = { ...FIVE.result.scores, [ANA]: 3, [BETO]: 2 };
	return {
		play: { ...FIVE.play, hands: without(FIVE.play.hands), tables },
		result: {
			...FIVE.result,
			scores,
			wins: scores,
			hands: without(FIVE.result.hands),
			tables,
			result: {
				outcomes: { ...without(FIVE.result.result.outcomes), [ANA]: { outcome: 'win', points: 1 } },
			},
		},
		seats: FIVE.seats,
	};
})();

/** The room as the game gets it: Beto's screen in `phase`, unless told otherwise. */
export function snapshotOf(
	phase: string,
	{
		view = VIEWS[phase as TwentyOnePhase] ?? {},
		own = phase === 'play' ? OWN : null,
		you = BETO,
		host = ANA,
		watching = false,
		live = true,
		step = 7,
		deadline = DEADLINE,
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
 * Someone in the audience's screen in `phase`, with the audience's seat dealt in: the seat is
 * theirs, and its own view of the hand their private view, unless told otherwise.
 */
export function audienceOf(
	phase: 'play' | 'result',
	extra: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot {
	return {
		...snapshotOf(phase, {
			view: AUDIENCE_VIEWS[phase],
			own: phase === 'play' ? AUDIENCE_OWN : null,
			you: AUDIENCE_SEAT,
			...extra,
		}),
		inAudience: true,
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
 * A context with the room fixed at `room`, whose actions are answered by `answer`, and the server's
 * clock at `now`, or not known yet with null.
 */
export function contextOf(
	room: GameSnapshot,
	t: GameTranslate<typeof en>,
	answer: GameContext['act'] = () => new Promise(() => {}),
	now: number | null = 0,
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
	};
}
