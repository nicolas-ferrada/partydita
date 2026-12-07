// The Impostor's options: what the host may pick for it in the lobby, the presets the app offers,
// and the options as the room holds them.
import type { ContentLocale } from './locales';
import { among, number, object, oneOf, string, type Reader } from './parse';
import { selectGame, type Action, type SelectGameErrorCode } from './roomActions';

/** For `rounds`, `laps` and `turnSec`: the server picks by how many are seated. */
export const IMPOSTOR_AUTO = 0;

/**
 * How many rounds `rounds: IMPOSTOR_AUTO` plays, as the server's API documents it: `rounds`, or
 * `fewRounds` when exactly `fewPlayers` are seated as the game starts.
 */
export const IMPOSTOR_AUTO_ROUNDS = { rounds: 3, fewPlayers: 3, fewRounds: 2 } as const;

/** The category that draws a random one each round. */
export const IMPOSTOR_MIX = 'mix';

/**
 * The categories' ids, the same in both content languages, by pack. Their names come in the
 * views, in the room's content language.
 */
export const IMPOSTOR_CATEGORIES = {
	/** Always in the mix. */
	general: [
		'animals',
		'fruits_vegetables',
		'food',
		'desserts',
		'drinks',
		'home_objects',
		'kitchen',
		'clothing',
		'jobs',
		'sports',
		'city_places',
		'nature',
		'transport',
		'instruments',
		'school_office',
		'toys_games',
		'fantasy',
		'technology',
		'space',
		'celebrations',
		'sea_beach',
		'body',
		'tools',
		'dinosaurs',
		'health',
		'travel',
		'halloween',
		'cars',
		'places',
		'music',
		'camping',
		'farm',
		'circus',
	],
	/** Gamer and geek: in the mix only with `gamer`. */
	gamer: [
		'video_games',
		'retro_games',
		'mobile_games',
		'nintendo',
		'game_characters',
		'pokemon',
		'minecraft',
		'game_stuff',
		'gamer_slang',
		'gaming_gear',
		'internet',
		'apps',
		'anime',
		'anime_characters',
		'superheroes',
	],
	/** Each about a single game: in the mix only with `gamer`. */
	decks: [
		'roblox',
		'fortnite',
		'league_of_legends',
		'among_us',
		'zelda',
		'free_fire',
		'clash_royale',
		'valorant',
		'gta',
		'genshin',
	],
} as const;

export type ImpostorCategoryId =
	(typeof IMPOSTOR_CATEGORIES)[keyof typeof IMPOSTOR_CATEGORIES][number];

/** No regional word forms: the widest Latin American Spanish, US English, or Brazilian Portuguese. */
export const NEUTRAL_REGION = '';

/**
 * The regional word forms, by the content language they belong to. One that doesn't belong to the
 * room's content language plays as the neutral one. Portuguese has the neutral one alone.
 */
export const IMPOSTOR_REGIONS = {
	es: ['AR', 'CL', 'CO', 'MX', 'PE', 'ES'],
	en: ['UK'],
	pt: [],
} as const satisfies { readonly [Locale in ContentLocale]: readonly string[] };

/** The word card stays hidden until tapped, unless `off`. The server only passes it on. */
export const HIDE_WORD_MODES = ['auto', 'on', 'off'] as const;

export type HideWordMode = (typeof HIDE_WORD_MODES)[number];

/**
 * The ranges `room.select_game` takes for the Impostor's numbers, as the server's API documents
 * them: it refuses a value outside them with `bad_options`, so `selectImpostor` never sends one.
 * Each is a whole number from `min` to `max`; `rounds`, `laps` and `turnSec` also take
 * `IMPOSTOR_AUTO`.
 */
export const IMPOSTOR_RANGES = {
	rounds: { min: 1, max: 10 },
	/** Laps of clues per round. */
	laps: { min: 1, max: 3 },
	/** Seconds per clue turn. */
	turnSec: { min: 10, max: 60 },
	/** Seconds to vote. A runoff takes its own time. */
	voteSec: { min: 20, max: 60 },
} as const;

/** The discussion's lengths, in seconds. With 0 there is none: the vote opens after the last clue. */
export const IMPOSTOR_DISCUSSION_SECONDS = [0, 30, 60, 90, 120] as const;

/** For accessibility: what every timer of the game is multiplied by. */
export const IMPOSTOR_TIME_SCALES = [1, 1.5, 2] as const;

/** The Impostor's options, as the room holds them: each one there, defaults filled in. */
export interface ImpostorOptions {
	/** `IMPOSTOR_MIX`, or a category's id. */
	readonly category: string;
	/** `NEUTRAL_REGION`, or one of `IMPOSTOR_REGIONS`. */
	readonly region: string;
	/** Rounds in the game, or `IMPOSTOR_AUTO`. */
	readonly rounds: number;
	/** Laps of clues per round, or `IMPOSTOR_AUTO`. */
	readonly laps: number;
	/** Seconds per clue turn, or `IMPOSTOR_AUTO`. */
	readonly turnSec: number;
	/** One of `IMPOSTOR_DISCUSSION_SECONDS`. */
	readonly discussionSec: number;
	readonly voteSec: number;
	/** One of `IMPOSTOR_TIME_SCALES`. */
	readonly timeScale: number;
	readonly hideWord: HideWordMode;
	/** With `IMPOSTOR_MIX`, the mix draws the gamer packs too. A category picked by hand always plays. */
	readonly gamer: boolean;
}

/**
 * The presets the app offers, each about `IMPOSTOR_PRESET_MINUTES` long. Each sets the rounds, and
 * leaves every other option at its default.
 */
export const IMPOSTOR_PRESETS = {
	quick: { rounds: 2 },
	normal: { rounds: IMPOSTOR_AUTO },
	long: { rounds: 5 },
} as const satisfies Readonly<Record<string, Partial<ImpostorOptions>>>;

export type ImpostorPreset = keyof typeof IMPOSTOR_PRESETS;

/** About how long a game at each preset plays, in minutes, as the lobby says it. */
export const IMPOSTOR_PRESET_MINUTES = {
	quick: 5,
	normal: 8,
	long: 14,
} as const satisfies Readonly<Record<ImpostorPreset, number>>;

// Read as plain strings and numbers, so that a value a newer server takes, such as a new category,
// still reads: only what the app sends is held to the ranges.
const impostorOptions: Reader<ImpostorOptions> = object((options) => ({
	category: options.required('category', string),
	region: options.required('region', string),
	rounds: options.required('rounds', number),
	laps: options.required('laps', number),
	turnSec: options.required('turnSec', number),
	discussionSec: options.required('discussionSec', number),
	voteSec: options.required('voteSec', number),
	timeScale: options.required('timeScale', number),
	hideWord: options.required('hideWord', oneOf(HIDE_WORD_MODES)),
	gamer: options.required('gamer', oneOf([true, false])),
}));

/**
 * Reads the Impostor's options as the room holds them: a `SelectedGame`'s, or a `game_selected`'s.
 * Throws a ProtocolError when they're off-shape.
 */
export function readImpostorOptions(options: unknown): ImpostorOptions {
	return impostorOptions(options, 'options');
}

const CATEGORIES: readonly unknown[] = [IMPOSTOR_MIX, ...Object.values(IMPOSTOR_CATEGORIES).flat()];
const REGIONS: readonly unknown[] = [NEUTRAL_REGION, ...Object.values(IMPOSTOR_REGIONS).flat()];

const whole =
	({ min, max }: { readonly min: number; readonly max: number }) =>
	(value: unknown): boolean =>
		Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

const wholeOrAuto =
	(range: { readonly min: number; readonly max: number }) =>
	(value: unknown): boolean =>
		value === IMPOSTOR_AUTO || whole(range)(value);

/** Whether each option's value is one `room.select_game` takes. */
const TAKES: { readonly [Key in keyof ImpostorOptions]: (value: unknown) => boolean } = {
	category: among(CATEGORIES),
	region: among(REGIONS),
	rounds: wholeOrAuto(IMPOSTOR_RANGES.rounds),
	laps: wholeOrAuto(IMPOSTOR_RANGES.laps),
	turnSec: wholeOrAuto(IMPOSTOR_RANGES.turnSec),
	discussionSec: among(IMPOSTOR_DISCUSSION_SECONDS),
	voteSec: whole(IMPOSTOR_RANGES.voteSec),
	timeScale: among(IMPOSTOR_TIME_SCALES),
	hideWord: among(HIDE_WORD_MODES),
	gamer: (value) => typeof value === 'boolean',
};

/**
 * Picks the Impostor with these options, from a preset (`IMPOSTOR_PRESETS`) or field by field: one
 * left out takes its default. Null when one is out of its range, which the server would refuse.
 */
export function selectImpostor(
	options: Partial<ImpostorOptions> = {},
): Action<SelectGameErrorCode> | null {
	const sent: Partial<Record<keyof ImpostorOptions, unknown>> = {};
	// Only the options the contract defines go out, each checked.
	for (const key of Object.keys(TAKES) as (keyof ImpostorOptions)[]) {
		const value: unknown = options[key];
		if (value === undefined) continue;
		if (!TAKES[key](value)) return null;
		sent[key] = value;
	}
	return { ...selectGame('impostor'), payload: { gameId: 'impostor', options: sent } };
}
