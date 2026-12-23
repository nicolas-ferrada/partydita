// Fake snapshots of every phase, as the server sends their views, for the game's tests: never
// imported by the game itself. Ana hosts, Beto plays on this screen, Caro and Dani play, and Zoe
// watches. Round 2 of 3 plays the letter M; before round 1, the players write their categories and
// one of them is drawn.
import {
	FORGETFUL,
	type GameContext,
	type GameMemory,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
	type KitTranslate,
} from '@partydita/game-kit';
import { AUDIENCE_SEAT, type TuttiFruttiPhase } from '@partydita/protocol';
import type { Play } from './play';
import type { en } from './texts/en';

export const ANA = 'p-ana';
export const BETO = 'p-beto';
export const CARO = 'p-caro';
export const DANI = 'p-dani';
export const ZOE = 'p-zoe';

/** When the writing of round 2 opens and closes, on the server's clock. */
export const INPUT_OPENS_AT = 1_000_000;
export const WRITE_ENDS_AT = 1_060_000;

const CATEGORIES = [
	{ id: 'animal', name: 'Animal' },
	{ id: 'color', name: 'Color' },
	{ id: 'country', name: 'Country' },
	{ id: 'famous', name: 'Famous person', hint: 'real or fictional' },
	{ id: 'player_2', name: 'A Simpsons character' },
];

/** Before round 1: the same shape in every phase, each filling its own parts. */
const before = {
	round: 0,
	totalRounds: 3,
	players: [ANA, BETO, CARO, DANI],
	scores: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 },
	unique: {},
	letter: '',
	categories: [],
	candidates: null,
	drawn: null,
	articles: ['the', 'a', 'an'],
	inputOpensAt: 0,
	writeEndsAt: 0,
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
};

/** Round 2 as it opens. */
const writing = {
	...before,
	round: 2,
	scores: { [ANA]: 25, [BETO]: 30, [CARO]: 10, [DANI]: 15 },
	unique: { [ANA]: 1, [BETO]: 2 },
	letter: 'M',
	categories: CATEGORIES,
	inputOpensAt: INPUT_OPENS_AT,
	writeEndsAt: WRITE_ENDS_AT,
};

const group = (id: number, text: string, authors: readonly string[], extra: object = {}) => ({
	id,
	text,
	authors,
	flag: null,
	objectors: [],
	valid: null,
	points: null,
	...extra,
});

const review = [
	{
		id: 'animal',
		name: 'Animal',
		groups: [
			group(0, 'Monkey', [ANA, BETO], { valid: true, points: 5 }),
			group(1, 'Mouse', [CARO], { valid: true, points: 10 }),
		],
		wrongLetter: [{ playerId: DANI, text: 'Dog' }],
		blocked: [],
		empty: [],
		answered: 3,
		votable: true,
		resolved: true,
	},
	{
		id: 'color',
		name: 'Color',
		groups: [
			group(0, 'Magenta', [BETO], { objectors: [CARO] }),
			group(1, 'the Maroon', [ANA], { flag: 'article' }),
		],
		wrongLetter: [],
		blocked: [],
		empty: [CARO, DANI],
		answered: 2,
		votable: true,
		resolved: false,
	},
];

/**
 * While "Color" is under review, each of its groups says where it stands now, with everyone here:
 * three may object to each, so two void it.
 */
const reviewing = [
	review[0],
	{
		...review[1],
		groups: [
			{ ...review[1]?.groups[0], worth: 10, against: 1, need: 2, voided: false },
			{ ...review[1]?.groups[1], worth: 10, against: 0, need: 2, voided: false },
		],
	},
];

const result = {
	round: 2,
	letter: 'M',
	closedBy: 'basta',
	bastaBy: BETO,
	byCategory: { [ANA]: { animal: 5 }, [BETO]: { animal: 5, color: 20 }, [CARO]: { animal: 10 } },
	points: { [ANA]: 5, [BETO]: 25, [CARO]: 10, [DANI]: 0 },
	bastaPenalty: null,
	highlights: [{ playerId: BETO, categoryId: 'color', text: 'Magenta', points: 20 }],
};

const resolved = review.map((category) => ({ ...category, resolved: true }));

/** Each phase's public view, as the server sends it. */
export const VIEWS: { readonly [Phase in TuttiFruttiPhase]: object } = {
	category_write: { ...before, ready: [ANA] },
	category_draw: {
		...before,
		candidates: [
			{ id: 'player_1', name: 'Things in a fridge' },
			{ id: 'player_2', name: 'A Simpsons character' },
		],
		drawn: 'player_2',
	},
	writing,
	closing: {
		...writing,
		bastaBy: BETO,
		closingAt: WRITE_ENDS_AT - 30_000,
		closedBy: 'basta',
	},
	review: {
		...writing,
		bastaBy: BETO,
		closedBy: 'basta',
		review: reviewing,
		reviewIndex: 1,
		ready: [ANA],
	},
	round_result: {
		...writing,
		bastaBy: BETO,
		closedBy: 'basta',
		scores: { [ANA]: 30, [BETO]: 55, [CARO]: 20, [DANI]: 15 },
		review: resolved,
		reviewIndex: 1,
		result,
	},
	game_over: {
		...writing,
		round: 3,
		letter: 'P',
		scores: { [ANA]: 40, [BETO]: 70, [CARO]: 35, [DANI]: 15, [AUDIENCE_SEAT]: 20 },
		categories: CATEGORIES.map((category) =>
			category.id === 'player_2' ? { ...category, by: CARO } : category,
		),
		result: { ...result, round: 3, letter: 'P', points: { [BETO]: 15 } },
		winners: [BETO],
		endReason: 'completed',
	},
};

/** The review of "Color" as the view holds Beto's objection to Ana's "the Maroon". */
export const OBJECTED_REVIEW: object = {
	...VIEWS.review,
	review: [
		reviewing[0],
		{
			...reviewing[1],
			groups: [
				reviewing[1]?.groups[0],
				{ ...reviewing[1]?.groups[1], objectors: [BETO], against: 1 },
			],
		},
	],
};

/**
 * Round 2 where the audience's seat plays it: what most of the audience wrote, Mouse with Caro and
 * Mauve alone, scored as a player's answers; and before round 1, where it plays none.
 */
export const AUDIENCE_VIEWS: { readonly [Phase in TuttiFruttiPhase]: object } = {
	...VIEWS,
	writing: { ...writing, audience: true },
	closing: { ...VIEWS.closing, audience: true },
	review: {
		...VIEWS.review,
		audience: true,
		review: [
			{
				...reviewing[0],
				groups: [
					group(0, 'Monkey', [ANA, BETO], { valid: true, points: 5 }),
					group(1, 'Mouse', [CARO, AUDIENCE_SEAT], { valid: true, points: 5 }),
				],
			},
			{
				...reviewing[1],
				groups: [
					...(reviewing[1]?.groups ?? []),
					group(2, 'Mauve', [AUDIENCE_SEAT], { worth: 10, against: 0, need: 2, voided: false }),
				],
			},
		],
	},
	round_result: {
		...VIEWS.round_result,
		audience: true,
		scores: { [ANA]: 30, [BETO]: 55, [CARO]: 15, [DANI]: 15, [AUDIENCE_SEAT]: 15 },
		review: [
			{
				...resolved[0],
				groups: [
					group(0, 'Monkey', [ANA, BETO], { valid: true, points: 5 }),
					group(1, 'Mouse', [CARO, AUDIENCE_SEAT], { valid: true, points: 5 }),
				],
			},
			{
				...resolved[1],
				groups: [
					...(resolved[1]?.groups ?? []),
					group(2, 'Mauve', [AUDIENCE_SEAT], { valid: true, points: 10 }),
				],
			},
		],
		result: {
			...result,
			byCategory: {
				...result.byCategory,
				[CARO]: { animal: 5 },
				[AUDIENCE_SEAT]: { animal: 5, color: 10 },
			},
			points: { ...result.points, [CARO]: 5, [AUDIENCE_SEAT]: 15 },
		},
	},
};

/** The player's private view, by what it holds. */
export const PRIVATE = {
	category: (category: string | null = 'Things in a fridge') => ({
		round: 0,
		role: 'player',
		category,
	}),
	answers: (round = 2, answers: Readonly<Record<string, string>> = { animal: 'Moose' }) => ({
		round,
		role: 'player',
		answers,
	}),
	/** With what the player sent and the server didn't let through. */
	blocked: (blocked: Readonly<Record<string, string>>) => ({
		round: 2,
		role: 'player',
		answers: { animal: 'Moose' },
		blocked,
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

/** The room as the game gets it: Beto's screen in `phase`, unless told otherwise. */
export function snapshotOf(
	phase: string,
	{
		view = VIEWS[phase as TuttiFruttiPhase] ?? {},
		own = null,
		you = BETO,
		host = ANA,
		watching = false,
		live = true,
		step = 7,
		deadline = 60_000,
		started = false,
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
	};
}

/**
 * The room as someone in its audience gets it, in `phase`: the seat as them, with no private view,
 * in round 2 where the seat plays it, unless told otherwise.
 */
export function audienceSnapshotOf(
	phase: string,
	{
		view = AUDIENCE_VIEWS[phase as TuttiFruttiPhase] ?? {},
		live = true,
	}: { view?: unknown; live?: boolean } = {},
): GameSnapshot {
	return {
		...snapshotOf(phase, { view, you: AUDIENCE_SEAT, live }),
		inAudience: true,
		crowd: { count: 3, top: [], last: null },
	};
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

/**
 * game-kit's texts as the tests read them: the key, then its values. The words are the app's, which
 * a game never imports.
 */
export const kit = ((key: string, params?: Readonly<Record<string, string | number>>) =>
	[key, ...Object.values(params ?? {})].join(' ')) as KitTranslate;

/**
 * A context with the room fixed at `room`, whose actions are recorded and answered by `answer`, and
 * whose device keeps what `memory` does: nothing, unless told otherwise.
 */
export function contextOf(
	room: GameSnapshot,
	t: GameTranslate<typeof en>,
	answer: GameContext['act'] = () => new Promise(() => {}),
	memory: GameMemory = FORGETFUL,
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
		clock: { now: () => INPUT_OPENS_AT + 20_000 },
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
		memory,
	};
}

/** What the screen hands its parts, for a part drawn alone: nothing it asks goes anywhere. */
export function playOf(t: GameTranslate<typeof en>): Play {
	return {
		t,
		kit,
		clock: { now: () => INPUT_OPENS_AT + 20_000 },
		timers: { setTimeout: () => 0, clearTimeout() {} },
		you: BETO,
		seatOf: (id) => SEATS.find((seat) => seat.id === id),
		nameOf: (id) => SEATS.find((seat) => seat.id === id)?.name ?? id,
		labelOf: (id) => id,
		points: (count) => t('points', { count }),
		send() {},
		act: () => new Promise(() => {}),
		claimBack: () => () => {},
		claimHeight: () => () => {},
		pinFoot: () => () => {},
	};
}
