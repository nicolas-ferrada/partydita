// Fake snapshots of every phase, as the server sends their views, for the game's tests: never
// imported by the game itself. Ana hosts, Beto plays on this screen, Caro and Dani play. Four seats
// play four turns: the writing, a drawing, a description and a drawing. Each album is its writer's
// chain: Ana's goes "a cat riding a bicycle", Beto's drawing, Caro's "cat on a bike", Dani's drawing.
// A round of the Zapping plays the same seats in two turns, each chain starting with a phrase from
// the deck.
import {
	FORGETFUL,
	type GameContext,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
	type KitTranslate,
} from '@partydita/game-kit';
import { type Drawing, FILL } from '@partydita/game-kit/draw/drawing';
import type { DoodleChainPhase } from '@partydita/protocol';
import type { en } from './texts/en';
import { toWire } from './wire';

export const ANA = 'p-ana';
export const BETO = 'p-beto';
export const CARO = 'p-caro';
export const DANI = 'p-dani';
export const BOT = '@bot:1';

/** The server's time on the tests' clock. */
export const NOW = 1_000_000;

/**
 * A drawing as the room keeps it: a square, the bucket's red inside it and blue on the paper around
 * it, then a line over both and a dot.
 */
export const DRAWING: Drawing = [
	{
		ink: 0,
		thickness: 1,
		eraser: false,
		points: [128, 128, 384, 128, 384, 384, 128, 384, 128, 128],
		ms: 800,
	},
	{ ink: 1, thickness: FILL, eraser: false, points: [256, 256], ms: 0 },
	{ ink: 5, thickness: FILL, eraser: false, points: [32, 32], ms: 0 },
	{ ink: 0, thickness: 1, eraser: false, points: [64, 64, 256, 256, 448, 128], ms: 600 },
	{ ink: 3, thickness: 2, eraser: false, points: [256, 440], ms: 0 },
];

/** The drawing as it travels. */
export const DRAWING_WIRE = toWire(DRAWING);

/** Ana's album: her phrase, Beto's drawing, Caro's description, which rescued "cat", Dani's drawing. */
const anas = [
	{ kind: 'text', by: ANA, text: 'a cat riding a bicycle' },
	{ kind: 'drawing', by: BETO, drawing: '0:1' },
	{ kind: 'text', by: CARO, text: 'cat on a bike', link: { from: [1], to: [0], points: 1 } },
	{ kind: 'drawing', by: DANI, drawing: '0:3' },
];

/** Beto's album: his phrase, Caro's drawing, Dani out of time, Ana's blank drawing. */
const betos = [
	{ kind: 'text', by: BETO, text: 'a dog flying a kite' },
	{ kind: 'drawing', by: CARO, drawing: '1:1' },
	{ kind: 'text', by: DANI, text: 'a sunny day at the park', filled: true },
	{ kind: 'drawing', by: ANA, drawing: null, filled: true },
];

const PACE = { text: 3000, drawing: 3000, hold: 1500 };

const turn = {
	turn: 0,
	turns: 4,
	seats: [ANA, BETO, CARO, DANI],
	players: [ANA, BETO, CARO, DANI],
	startedAt: NOW - 10_000,
	endsAt: NOW + 20_000,
	delivered: [CARO],
	albums: [],
	reveal: null,
	pace: PACE,
	likes: [],
	scores: null,
	winners: [],
	endReason: null,
	options: { timeScale: 1 },
};

/** Each phase's public view, as the server sends it. */
export const VIEWS = {
	write: turn,
	draw: { ...turn, turn: 1, endsAt: NOW + 60_000, delivered: [CARO, DANI] },
	describe: { ...turn, turn: 2, delivered: [] },
	// Beto's album on screen, since its first step showed a moment ago: Caro's drawing replays.
	reveal: {
		...turn,
		turn: 3,
		startedAt: null,
		endsAt: null,
		delivered: [],
		albums: [anas, betos],
		reveal: { album: 1, from: 0, at: NOW - 4_000 },
		likes: [
			[0, 1, 2, 0],
			[0, 0, 0, 0],
		],
	},
	game_over: {
		...turn,
		turn: 3,
		startedAt: null,
		endsAt: null,
		delivered: [],
		albums: [anas, betos],
		likes: [
			[0, 1, 2, 0],
			[0, 1, 0, 0],
		],
		scores: { [ANA]: 1, [BETO]: 1, [CARO]: 1, [DANI]: 0 },
		winners: [ANA, BETO, CARO],
		endReason: 'completed',
	},
} as const satisfies { readonly [Phase in DoodleChainPhase]: object };

/** The reveal as in `VIEWS`, once the host hid Caro's drawing in Beto's album. */
export const HIDDEN_REVEAL = {
	...VIEWS.reveal,
	albums: [
		anas,
		[betos[0], { kind: 'drawing', by: CARO, drawing: null, hidden: true }, ...betos.slice(2)],
	],
};

/**
 * A round of the Zapping's cards: each chain the deck's phrase, nobody's, a drawing and a
 * description. Ana's chain is the first, Beto's drawing and Caro's "cat on a bike"; Beto's the
 * second, Caro's drawing and Dani's "a dog with a kite", which rescued "dog" and "kite".
 */
const CARDS = [
	[{ kind: 'text', by: null, text: 'a cat riding a bicycle' }, anas[1], anas[2]],
	[
		{ kind: 'text', by: null, text: 'a dog flying a kite' },
		betos[1],
		{
			kind: 'text',
			by: DANI,
			text: 'a dog with a kite',
			link: { from: [1, 4], to: [1, 4], points: 2 },
		},
	],
];

/** A round of the Zapping's turn: its first is the deck's, so it draws in turn 1 of 3. */
const zappingTurn = {
	...turn,
	turn: 1,
	turns: 3,
	zapping: true,
	pace: { ...PACE, hold: 0 },
};

/**
 * A round of the Zapping's views, in the phases it plays, with no writing and no podium. Beto's own
 * views in its turns are `PRIVATE`'s drawing and description: the deck's phrase his chain starts
 * with, then Dani's drawing.
 */
export const ZAPPING_VIEWS = {
	// 15 s into its 45.
	draw: { ...zappingTurn, startedAt: NOW - 15_000, endsAt: NOW + 30_000, delivered: [CARO] },
	// 5 s into its 20.
	describe: {
		...zappingTurn,
		turn: 2,
		startedAt: NOW - 5_000,
		endsAt: NOW + 15_000,
		delivered: [],
	},
	// The second card, a second in: its phrase over Caro's drawing, which replays.
	reveal: {
		...zappingTurn,
		turn: 2,
		startedAt: null,
		endsAt: null,
		delivered: [],
		albums: CARDS,
		reveal: { album: 1, from: 0, at: NOW - 1_000 },
		likes: [
			[0, 1, 2],
			[0, 0, 0],
		],
	},
} as const satisfies Partial<{ readonly [Phase in DoodleChainPhase]: object }>;

/** The second card 4 s in: Dani's description under the drawing, its rescued words lit. */
export const ZAPPING_DESCRIBED = {
	...ZAPPING_VIEWS.reveal,
	reveal: { ...ZAPPING_VIEWS.reveal.reveal, at: NOW - 4_000 },
};

/** The player's private view, by the phase it's of. */
export const PRIVATE = {
	spectator: { role: 'spectator' },
	write: {
		role: 'player',
		turn: 0,
		chain: 1,
		prev: null,
		idea: 'a dog flying a kite',
		ideasLeft: 3,
	},
	draw: {
		role: 'player',
		turn: 1,
		chain: 0,
		prev: { kind: 'text', text: 'a cat riding a bicycle' },
	},
	describe: { role: 'player', turn: 2, chain: 3, prev: { kind: 'drawing', drawing: '3:1' } },
	likes: { role: 'player', likes: { 0: 2 } },
} as const;

const seat = (id: string, name: string, bot = false): GameSeat => ({
	id,
	name,
	avatar: null,
	character: { body: 'pink', accessory: 'none', accent: 'pink' },
	bot,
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
		view = VIEWS[phase as DoodleChainPhase] ?? {},
		own = null,
		you = BETO,
		host = ANA,
		watching = false,
		live = true,
		step = 7,
		deadline = NOW + 15_000,
		started = false,
		inAudience,
		streamerMode,
		seats = SEATS,
		asRound,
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
		streamerMode?: boolean;
		seats?: readonly GameSeat[];
		/** A round of the Zapping's, as the match hands it. */
		asRound?: boolean;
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
		started,
		...(inAudience === undefined ? {} : { inAudience }),
		...(streamerMode === undefined ? {} : { streamerMode }),
		...(asRound === undefined ? {} : { asRound }),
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
