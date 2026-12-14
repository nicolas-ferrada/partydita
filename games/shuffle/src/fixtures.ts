// Fake snapshots of every phase of a match, as the server sends their views, and the app's other
// games by fake names, for the game's tests: never imported by the game itself. Ana hosts, Beto
// plays on this screen, Caro and Dani play, and Zoe arrived since the last spin, so she watches.
// It's the second of five rounds: the first was Rate's, and the second is Trivia's.
import {
	FORGETFUL,
	type ActionOutcome,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
	type KitTranslate,
	type OtherGames,
	type Readable,
	type RoundsContext,
} from '@partydita/game-kit';
import type { PaletteColor } from '@partydita/game-kit/palette';
import { SHUFFLE_WHEEL, type Action } from '@partydita/protocol';
import type { en } from './texts/en';

export const ANA = 'p-ana';
export const BETO = 'p-beto';
export const CARO = 'p-caro';
export const DANI = 'p-dani';
export const ZOE = 'p-zoe';

/** The phase's deadline, on the server's clock, which the tests' clock reads 0 on. */
export const DEADLINE = 4_000;

/** The first round: Rate's, Ana first, Beto second, Caro and Dani with nothing. */
const RATE_ROUND = {
	game: 'rate',
	places: { [ANA]: 1, [BETO]: 2, [CARO]: null, [DANI]: null },
	points: { [ANA]: 10, [BETO]: 7, [CARO]: 0, [DANI]: 0 },
	double: false,
};

/** The second: Trivia's, Beto first, Ana and Caro tied. */
const QUIZ_ROUND = {
	game: 'quiz',
	places: { [ANA]: 2, [BETO]: 1, [CARO]: 2, [DANI]: null },
	points: { [ANA]: 7, [BETO]: 10, [CARO]: 7, [DANI]: 0 },
	double: false,
};

const match = {
	stage: 2,
	stages: 5,
	double: false,
	pool: [...SHUFFLE_WHEEL],
	players: [ANA, BETO, CARO, DANI],
	scores: { [ANA]: 10, [BETO]: 7, [CARO]: 0, [DANI]: 0 },
	wins: { [ANA]: 1, [BETO]: 0, [CARO]: 0, [DANI]: 0 },
	next: null,
	spinAt: -1_000,
	skippedNow: null,
	current: null,
	history: [RATE_ROUND],
	winners: [],
	tiebreak: 'none',
	endReason: null,
};

/** The phases the fixtures have a view of: a round's is Trivia's question. */
export type FixturePhase = 'spin' | 'round' | 'standings' | 'game_over';

/** Each phase's public view, as the server sends it. */
export const VIEWS = {
	spin: { ...match, next: 'quiz' },
	round: {
		...match,
		current: { game: 'quiz', phase: 'question', deadline: DEADLINE, view: { index: 0 } },
	},
	standings: {
		...match,
		scores: { [ANA]: 17, [BETO]: 17, [CARO]: 7, [DANI]: 0 },
		wins: { [ANA]: 1, [BETO]: 1, [CARO]: 0, [DANI]: 0 },
		history: [RATE_ROUND, QUIZ_ROUND],
	},
	game_over: {
		...match,
		stage: 5,
		double: true,
		scores: { [ANA]: 41, [BETO]: 38, [CARO]: 21, [DANI]: 9 },
		wins: { [ANA]: 2, [BETO]: 2, [CARO]: 1, [DANI]: 0 },
		history: [RATE_ROUND, QUIZ_ROUND, RATE_ROUND, QUIZ_ROUND, RATE_ROUND],
		winners: [ANA],
		endReason: 'completed',
	},
} as const;

/** The room's phase of each fixture. */
export const ROOM_PHASES: Readonly<Record<FixturePhase, string>> = {
	spin: 'spin',
	round: 'quiz:question',
	standings: 'standings',
	game_over: 'game_over',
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
	seat(ZOE, 'Zoe'),
];

/** The room as the game gets it: Beto's screen in `phase`, unless told otherwise. */
export function snapshotOf(
	phase: FixturePhase,
	{
		view = VIEWS[phase],
		roomPhase = ROOM_PHASES[phase],
		you = BETO,
		host = ANA,
		watching = you === ZOE,
		live = true,
		step = 7,
		deadline = DEADLINE,
	}: {
		view?: unknown;
		/** The room's phase, where it isn't the fixture's own. */
		roomPhase?: string;
		you?: string;
		host?: string | null;
		watching?: boolean;
		live?: boolean;
		step?: number;
		deadline?: number | null;
	} = {},
): GameSnapshot {
	return {
		phase: roomPhase,
		deadline,
		step,
		view,
		private: null,
		seats: SEATS,
		you,
		host,
		watching,
		live,
		started: false,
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

/** Fake names of the app's games, in English: the Spanish ones are marked as such. */
const NAMES: Readonly<Record<string, string>> = {
	shuffle: 'Match of games',
	impostor: 'Who lies',
	tutti_frutti: 'Fruit salad',
	rate: 'Rate it',
	dilemma: 'This or that',
	hidden_word: 'Word balloon',
	quiz: 'Trivia night',
	twenty_one: 'Cards to 21',
	cambio: 'Switch it',
};

/** A fake name, in `locale`. */
const said = (locale: 'en' | 'es', text: string): string =>
	locale === 'es' ? `[es] ${text}` : text;

/** The colors the fake games' cards take, in turn. */
const CARD_COLORS: readonly PaletteColor[] = ['pink', 'orange', 'yellow', 'sky'];

/** A fake game's scene: one shape, which says which game it is for a test to find. */
export const fakeScene = (id: string): string =>
	`<circle cx="60" cy="60" r="30" fill="#fff" data-game="${id}"/>`;

/**
 * The app's other games by fake names in `locale`, as the app hands them: any game's name by its id,
 * and those a match can play a round of, `rounds`, in the wheel's order unless told otherwise, each
 * with a fake card's picture.
 */
export function gamesOf(
	locale: 'en' | 'es',
	rounds: readonly string[] = SHUFFLE_WHEEL,
): OtherGames {
	const nameOf = (id: string): string | null =>
		Object.prototype.hasOwnProperty.call(NAMES, id) ? said(locale, NAMES[id] ?? id) : null;
	return {
		name: nameOf,
		rounds: rounds.map((id, at) => ({
			id: id as (typeof SHUFFLE_WHEEL)[number],
			name: () => nameOf(id) ?? id,
			line: () => said(locale, `A line for ${NAMES[id] ?? id}`),
			card: { color: CARD_COLORS[at % CARD_COLORS.length] ?? 'pink', scene: fakeScene(id) },
		})),
	};
}

/** A store fixed at `value`. */
export const fixed = <Value>(value: Value): Readable<Value> => ({
	subscribe(run: (value: Value) => void) {
		run(value);
		return () => {};
	},
	state: value,
});

/** A context with the room fixed at `room`, whose actions are answered by `answer`. */
export function contextOf(
	room: GameSnapshot,
	t: GameTranslate<typeof en>,
	{
		answer = () => new Promise(() => {}),
		games = gamesOf('en'),
	}: {
		answer?: (action: Action<string>) => Promise<ActionOutcome>;
		games?: OtherGames;
	} = {},
): RoundsContext<typeof en> {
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
		games,
		rounds: {
			preload() {},
			play: () => ({ unmount: () => Promise.resolve() }),
			covered: fixed(false),
		},
	};
}
