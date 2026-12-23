// Fake snapshots of every phase, as the server sends their views, for the game's tests and the
// app's checks: never imported by the game itself. Ana hosts, Beto plays on this screen, Caro and
// Dani play, and Zoe watches. With 4, it's a game of the last one standing; the same game with 2,
// Ana and Beto sharing their hearts and chasing their record; and the four of them in a round of the
// Zapping, with no hearts. The server's clock reads `NOW` as the page opens.
import {
	FORGETFUL,
	type GameContext,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
	type KitTranslate,
} from '@partydita/game-kit';
import type { CambioPhase, Character } from '@partydita/protocol';
import { msOf, schedule, type MicrogameId } from './sim';
import type { en } from './texts/en';

export const ANA = 'p-ana';
export const BETO = 'p-beto';
export const CARO = 'p-caro';
export const DANI = 'p-dani';
export const ZOE = 'p-zoe';

/** The server's clock as the screen opens. */
export const NOW = 1_765_300_000_000;

const FOUR = [ANA, BETO, CARO, DANI];
const each = <T>(ids: readonly string[], value: T): Record<string, T> =>
	Object.fromEntries(ids.map((id) => [id, value]));

/** The first block, 3 s before it starts: the four tapped microgames, each once. */
const ready = {
	sim: 9,
	mode: 'last',
	players: FOUR,
	maxHearts: 4,
	block: 1,
	otra: 0,
	seed: 2860486313,
	list: ['cuerda', 'carril', 'apila', 'tronco'],
	first: 1,
	speed: 10,
	level: 1,
	sudden: false,
	startsAt: NOW + 3000,
	in: FOUR,
	hearts: each(FOUR, 4),
	shared: null,
	results: each(FOUR, [null, null, null, null]),
	extra: each(FOUR, [null, null, null, null]),
	out: {},
	passed: each(FOUR, 0),
	points: each(FOUR, 0),
	together: 0,
	pairScore: 0,
	record: 0,
	newRecord: false,
	last: null,
	scores: {},
	winners: [],
	endReason: null,
};

/**
 * The second block, a second into its first microgame's play: Ana passed it already, two past its
 * goal, and Dani, out in the first block, watches.
 */
const playing = {
	...ready,
	block: 2,
	first: 5,
	speed: 11,
	startsAt: NOW - 1900,
	list: ['cuerda', 'infla', 'carril', 'infla'],
	in: [ANA, BETO, CARO],
	hearts: { [ANA]: 4, [BETO]: 3, [CARO]: 2, [DANI]: 0 },
	results: {
		[ANA]: [1, null, null, null],
		[BETO]: [null, null, null, null],
		[CARO]: [null, null, null, null],
	},
	extra: {
		[ANA]: [2, null, null, null],
		[BETO]: [null, null, null, null],
		[CARO]: [null, null, null, null],
	},
	out: { [DANI]: 3 },
	passed: { [ANA]: 4, [BETO]: 3, [CARO]: 2, [DANI]: 1 },
	points: { [ANA]: 4, [BETO]: 2, [CARO]: 1, [DANI]: 0 },
	last: {
		block: 1,
		lost: { [BETO]: 1, [CARO]: 2, [DANI]: 4 },
		out: [DANI],
		extra: {
			[ANA]: [1, 1, 1, 1],
			[BETO]: [1, 0, 1, 0],
			[CARO]: [0, 1, 0, 0],
			[DANI]: [0, 0, 0, null],
		},
	},
};

/** `view`'s block on, its first microgame's rope past the feet of one who let it come. */
const missedBy = <V extends { readonly startsAt: number }>(view: V): V => ({
	...view,
	startsAt: NOW - 3900,
});

/** Each phase's public view in a game of 4, as the server sends it. */
export const VIEWS = {
	ready,
	playing,
	game_over: {
		...playing,
		block: 5,
		hearts: { [ANA]: 1, [BETO]: 0, [CARO]: 0, [DANI]: 0 },
		in: [ANA],
		out: { [BETO]: 19, [CARO]: 14, [DANI]: 3 },
		points: { [ANA]: 9, [BETO]: 4, [CARO]: 2, [DANI]: 0 },
		// How far each got, in thousands: the winner past the last microgame played, the others with
		// their points under it.
		scores: { [ANA]: 21_000, [BETO]: 19_004, [CARO]: 14_002, [DANI]: 3_000 },
		winners: [ANA],
		endReason: 'completed',
	},
} as const satisfies { readonly [Phase in CambioPhase]: object };

/**
 * The second block three seconds into its first microgame's play, on the screen of one who let the
 * rope catch them, whose board plays on: the room hasn't said so yet.
 */
export const MISSED = missedBy(playing);

/**
 * The second block as Beto watches it, out in the first one with Dani: Ana already made its first
 * microgame, and Caro missed it.
 */
export const FELL = {
	...playing,
	in: [ANA, CARO],
	hearts: { [ANA]: 4, [BETO]: 0, [CARO]: 1, [DANI]: 0 },
	results: { [ANA]: [1, null, null, null], [CARO]: [0, null, null, null] },
	extra: { [ANA]: [2, null, null, null], [CARO]: [0, null, null, null] },
	out: { [BETO]: 4, [DANI]: 3 },
	last: {
		block: 1,
		lost: { [BETO]: 4, [CARO]: 2, [DANI]: 4 },
		out: [DANI, BETO],
		extra: {
			[ANA]: [1, 1, 1, 1],
			[BETO]: [1, 0, 1, null],
			[CARO]: [0, 1, 0, 0],
			[DANI]: [0, 0, 0, null],
		},
	},
};

/** The second block about to start, after the first one: Dani fell, and it goes faster. */
export const NEXT_BLOCK = {
	...playing,
	startsAt: NOW + 3000,
	results: each([ANA, BETO, CARO], [null, null, null, null]),
	extra: each([ANA, BETO, CARO], [null, null, null, null]),
};

/**
 * The second block played out on Beto's screen, the room about to close it: everyone's points in
 * its last microgame show side by side, Beto's two past the goal the most.
 */
export const PLAYED = {
	...playing,
	startsAt: NOW - 60_000,
	hearts: { [ANA]: 3, [BETO]: 2, [CARO]: 2, [DANI]: 0 },
	results: {
		[ANA]: [1, 1, 0, 1],
		[BETO]: [1, 0, 1, 1],
		[CARO]: [1, 1, 1, 1],
	},
	extra: {
		[ANA]: [2, 1, 0, 1],
		[BETO]: [1, 0, 1, 2],
		[CARO]: [0, 1, 1, 0],
	},
};

const PAIR = [ANA, BETO];

/** Each phase's public view in a game of 2: Ana and Beto share 4 hearts, their record 9. */
export const DUO_VIEWS = {
	ready: {
		...ready,
		mode: 'duo',
		players: PAIR,
		in: PAIR,
		hearts: {},
		shared: 4,
		results: each(PAIR, [null, null, null, null]),
		extra: each(PAIR, [null, null, null, null]),
		passed: each(PAIR, 0),
		points: each(PAIR, 0),
		record: 9,
	},
	playing: {
		...playing,
		mode: 'duo',
		players: PAIR,
		in: PAIR,
		hearts: {},
		shared: 3,
		results: { [ANA]: [1, null, null, null], [BETO]: [null, null, null, null] },
		extra: { [ANA]: [1, null, null, null], [BETO]: [null, null, null, null] },
		out: {},
		passed: each(PAIR, 3),
		points: { [ANA]: 2, [BETO]: 1 },
		together: 3,
		pairScore: 6,
		record: 9,
		last: {
			block: 1,
			lost: { [BETO]: 1 },
			out: [],
			extra: { [ANA]: [1, 0, 1, 0], [BETO]: [0, 1, 0, 0] },
		},
	},
	game_over: {
		...playing,
		mode: 'duo',
		players: PAIR,
		in: PAIR,
		block: 4,
		hearts: {},
		shared: 0,
		results: each(PAIR, [0, null, null, null]),
		extra: each(PAIR, [0, null, null, null]),
		out: {},
		passed: { [ANA]: 13, [BETO]: 12 },
		points: { [ANA]: 5, [BETO]: 4 },
		together: 12,
		pairScore: 21,
		record: 9,
		newRecord: true,
		last: null,
		scores: { [ANA]: 13_000, [BETO]: 13_000 },
		winners: PAIR,
		endReason: 'completed',
	},
} as const satisfies { readonly [Phase in CambioPhase]: object };

/**
 * The pair's second block played out on Beto's screen, the room about to close it: their points in
 * its last microgame side by side, by their faces, and their score beside their hearts.
 */
export const DUO_PLAYED = {
	...DUO_VIEWS.playing,
	startsAt: NOW - 60_000,
	results: { [ANA]: [1, 1, 1, 1], [BETO]: [1, 1, 0, 1] },
	extra: { [ANA]: [1, 0, 2, 1], [BETO]: [0, 1, 0, 2] },
};

/** A block's row with none of its four microgames played. */
const UNPLAYED = [null, null, null, null];

/** A round of the Zapping's one block, 3 s before it starts: four microgames, with no hearts. */
const zappingReady = {
	...ready,
	mode: 'zapping',
	maxHearts: 0,
	list: ['cuerda', 'tronco', 'salto', 'infla'],
	speed: 11,
	hearts: each(FOUR, 0),
	results: each(FOUR, UNPLAYED),
	extra: each(FOUR, UNPLAYED),
};

/**
 * Each phase's public view in a round of the Zapping, as the server sends it: there's no podium,
 * since the match goes on to its standings. Playing, a second into its first microgame's play: Ana
 * made it already, two past its goal, and Dani missed it.
 */
export const ZAPPING_VIEWS = {
	ready: zappingReady,
	playing: {
		...zappingReady,
		startsAt: NOW - 1900,
		results: {
			...each(FOUR, UNPLAYED),
			[ANA]: [1, null, null, null],
			[DANI]: [0, null, null, null],
		},
		extra: {
			...each(FOUR, UNPLAYED),
			[ANA]: [2, null, null, null],
			[DANI]: [0, null, null, null],
		},
	},
} as const satisfies { readonly [Phase in Exclude<CambioPhase, 'game_over'>]: object };

/** The same three seconds into that play, on the screen of one who let the rope catch them. */
export const ZAPPING_MISSED = missedBy(ZAPPING_VIEWS.playing);

/**
 * The round of the Zapping played out on Beto's screen, the room about to close it: everyone's
 * tally, and their points in its last microgame side by side.
 */
export const ZAPPING_PLAYED = {
	...ZAPPING_VIEWS.playing,
	startsAt: NOW - 60_000,
	results: {
		[ANA]: [1, 1, 1, 0],
		[BETO]: [1, 0, 0, 1],
		[CARO]: [0, 0, 0, 0],
		[DANI]: [0, 1, 1, 1],
	},
	extra: {
		[ANA]: [2, 1, 0, 0],
		[BETO]: [1, 0, 0, 2],
		[CARO]: [0, 0, 0, 0],
		[DANI]: [0, 3, 0, 1],
	},
};

/**
 * When a block of `list` at `speed` starts for the server's clock to read `NOW` just into its last
 * microgame's payoff, as its change lands and the stage holds still.
 */
function startForLastChange(list: readonly string[], speed: number): number {
	const slots = schedule(list as readonly MicrogameId[], 1, speed);
	const last = slots[slots.length - 1];
	return NOW - msOf((last?.play ?? 0) + (last?.ticks ?? 0)) - 20;
}

/** A block's `rows` with its last microgame's not come yet. */
const withoutLast = (
	rows: Readonly<Record<string, readonly (number | null)[]>>,
): Record<string, (number | null)[]> =>
	Object.fromEntries(Object.entries(rows).map(([id, row]) => [id, [...row.slice(0, -1), null]]));

/**
 * The second block's last microgame just ended on Beto's screen, the stage holding still as its
 * change lands, everyone's points in it still on their way; and as they come, `PAID`: each face is
 * paid them, into its total.
 */
export const PAYING = {
	...PLAYED,
	startsAt: startForLastChange(PLAYED.list, PLAYED.speed),
	results: withoutLast(PLAYED.results),
	extra: withoutLast(PLAYED.extra),
};
export const PAID = { ...PLAYED, startsAt: PAYING.startsAt };

/** The same as a round of the Zapping. */
export const ZAPPING_PAYING = {
	...ZAPPING_PLAYED,
	startsAt: startForLastChange(ZAPPING_PLAYED.list, ZAPPING_PLAYED.speed),
	results: withoutLast(ZAPPING_PLAYED.results),
	extra: withoutLast(ZAPPING_PLAYED.extra),
};
export const ZAPPING_PAID = { ...ZAPPING_PLAYED, startsAt: ZAPPING_PAYING.startsAt };

const seat = (id: string, name: string, character: Character): GameSeat => ({
	id,
	name,
	avatar: null,
	character,
	bot: false,
	away: false,
});

/** Each one in a character of their own: Beto pink, in a sky-blue beanie. */
export const SEATS: readonly GameSeat[] = [
	seat(ANA, 'Ana', { body: 'mint', accessory: 'crown', accent: 'gold' }),
	seat(BETO, 'Beto', { body: 'pink', accessory: 'beanie', accent: 'sky' }),
	seat(CARO, 'Caro', { body: 'lilac', accessory: 'beanie', accent: 'yellow' }),
	seat(DANI, 'Dani', { body: 'sky', accessory: 'cap', accent: 'orange', face: 'glasses' }),
];

/** The room as the game gets it: Beto's screen in `phase`, unless told otherwise. */
export function snapshotOf(
	phase: string,
	{
		view = VIEWS[phase as CambioPhase] ?? {},
		own = null,
		you = BETO,
		host = ANA,
		watching = false,
		live = true,
		step = 7,
		deadline = null,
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
		started: false,
		live,
	};
}

/** The game's texts as the tests read them: each with its parameters filled in. */
export function translatorOf(
	texts: Readonly<Record<keyof typeof en, string>>,
): GameTranslate<typeof en> {
	return ((key: keyof typeof en, params?: Readonly<Record<string, string | number>>) =>
		texts[key].replace(/\{(\w+)\}/g, (whole, name: string) =>
			String(params?.[name] ?? whole),
		)) as GameTranslate<typeof en>;
}

/** game-kit's texts as the tests read them: the key, then its values. */
export const kit = ((key: string, params?: Readonly<Record<string, string | number>>) =>
	[key, ...Object.values(params ?? {})].join(' ')) as KitTranslate;

/**
 * A context with the room fixed at `room`, whose actions are answered by `answer`, and the server's
 * clock at `now`, or not known yet.
 */
export function contextOf(
	room: GameSnapshot,
	t: GameTranslate<typeof en>,
	answer: GameContext['act'] = () => new Promise(() => {}),
	now: number | null = NOW,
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
		sound: { load() {}, play() {}, playNow() {} },
		memory: FORGETFUL,
	};
}
