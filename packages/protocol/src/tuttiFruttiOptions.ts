// Tutti Frutti's options: what the host may pick for it in the lobby, the category deck, the
// presets the app offers, and the options as the room holds them.
import { among, arrayOf, number, object, oneOf, string, type Reader } from './parse';
import { selectGame, type Action, type SelectGameErrorCode } from './roomActions';
import { normalizeTuttiFruttiText } from './tuttiFruttiLetterCheck';

/**
 * Where the categories come from:
 * - `players`: before round 1, each player writes one, one of them is drawn and played, and the
 *   deck fills the rest;
 * - `classic`: the deck's classic ones (`TUTTI_FRUTTI_CLASSIC`), fewer of them or more from the
 *   deck as the count asks;
 * - `random`: the deck's;
 * - `chosen`: exactly the deck's picked in `chosen` and the host's own in `custom`.
 */
export const TUTTI_FRUTTI_CATEGORY_MODES = ['players', 'classic', 'random', 'chosen'] as const;

export type TuttiFruttiCategoryMode = (typeof TUTTI_FRUTTI_CATEGORY_MODES)[number];

/**
 * The sets the letters are drawn from, each by the room's content language. `custom` takes the
 * host's own (`customLetters`).
 */
export const TUTTI_FRUTTI_LETTER_SETS = ['classic', 'easy', 'all', 'custom'] as const;

export type TuttiFruttiLetterSet = (typeof TUTTI_FRUTTI_LETTER_SETS)[number];

/** The letters a `custom` set may take, each once at most, in either case. */
const CUSTOM_LETTERS = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';

/** The writing's longest time, in seconds. */
export const TUTTI_FRUTTI_WRITE_SECONDS = [60, 90, 120, 180] as const;

/** Who may call ¡Basta!: with every category filled, with all but one, or nobody, the clock only. */
export const TUTTI_FRUTTI_BASTA_MODES = ['full', 'all_but_one', 'off'] as const;

export type TuttiFruttiBastaMode = (typeof TUTTI_FRUTTI_BASTA_MODES)[number];

/**
 * For accessibility: what the players' categories', the writing's, the review's and the round
 * result's timers are multiplied by.
 */
export const TUTTI_FRUTTI_TIME_SCALES = [1, 1.5, 2] as const;

/** The deck's classic categories, the first in the deck. */
export const TUTTI_FRUTTI_CLASSIC = [
	'first_name',
	'animal',
	'fruit_veg',
	'food',
	'country',
	'color',
	'object',
	'job',
] as const;

/**
 * The category deck's ids, the same in both content languages, in the deck's order, which the
 * picker shows. Their names come in the views during a game, in the room's content language; the
 * lobby names them itself.
 */
export const TUTTI_FRUTTI_DECK = [
	...TUTTI_FRUTTI_CLASSIC,
	'last_name',
	'city',
	'brand',
	'sport',
	'body_part',
	'movie_show',
	'famous',
	'drink',
	'clothing',
	'vehicle',
	'verb',
	'adjective',
	'dessert',
	'candy',
	'breakfast',
	'spice',
	'instrument',
	'singer_band',
	'song',
	'music_genre',
	'cartoon',
	'hero_villain',
	'fairy_tale',
	'mythical',
	'historical',
	'video_game',
	'toy_game',
	'hobby',
	'insect',
	'sea_animal',
	'bird',
	'plant_flower',
	'capital',
	'geo_feature',
	'city_place',
	'house_part',
	'furniture',
	'kitchen',
	'bathroom',
	'school',
	'tool',
	'beach',
	'supermarket',
	'car_part',
	'feeling',
	'superpower',
	'pet_name',
	'excuse',
	'island',
	'gift',
	'green',
	'round',
	'flies',
	'noisy',
	'scary',
	'cold_thing',
	'hot_thing',
	'soft_thing',
	'heavy_thing',
	'shiny_thing',
	'wooden_thing',
	'breakable',
	'spins',
	'opens',
	'language',
	'space',
	'forest',
	'chore',
	'invention',
	'costume',
	'party_thing',
	'pocket_sized',
	'writing',
	'smelly',
	'boring',
	'makes_happy',
	'always_lost',
	'pirate',
	'stay_home_excuse',
	'million',
	'never_lend',
	'embarrassing',
	'game_character',
	'pokemon',
	'mobile_game',
	'game_series',
	'game_company',
	'gaming_gear',
	'game_world',
	'game_item',
	'game_genre',
	'character_class',
	'gamer_slang',
	'minecraft_thing',
	'game_villain',
	'anime',
	'special_move',
	'gamer_tag',
	'lose_excuse',
	'gamer_shout',
	'zombie_apocalypse',
	'real_life_achievement',
	'rage_trigger',
	'japan_thing',
	'comic_character',
	'hero_gear',
	'hero_name',
	'app_web',
	'emoji',
	'story_post',
	'wifi_name',
	'group_chat',
	'smells_good',
	'plugs_in',
	'bad_habit',
	'book',
	'school_subject',
	'collectible',
	'sharp_thing',
	'hospital',
	'throwable',
	'natural_phenomenon',
	'parents_say',
	'gem_metal',
	'expensive',
	'white_thing',
	'square_thing',
	'paper_thing',
	'grows',
	'soccer',
	'christmas',
	'winnable',
	'unit_measure',
	'medieval',
	'myth_figure',
	'farm',
	'has_numbers',
	'museum',
	'onomatopoeia',
	'has_buttons',
] as const;

export type TuttiFruttiCategoryId = (typeof TUTTI_FRUTTI_DECK)[number];

/**
 * The deck's gamer categories (video games and anime), in the deck's order: dealt only with
 * `gamer`, and always there to pick in `chosen` mode.
 */
export const TUTTI_FRUTTI_GAMER = [
	'video_game',
	'game_character',
	'pokemon',
	'mobile_game',
	'game_series',
	'game_company',
	'gaming_gear',
	'game_world',
	'game_item',
	'game_genre',
	'character_class',
	'gamer_slang',
	'minecraft_thing',
	'game_villain',
	'anime',
	'special_move',
	'gamer_tag',
] as const satisfies readonly TuttiFruttiCategoryId[];

/**
 * The ranges `room.select_game` takes for Tutti Frutti's numbers, as the server's API documents
 * them: it refuses a value outside them with `bad_options`, so `selectTuttiFrutti` never sends one.
 * Each is a whole number from `min` to `max`.
 */
export const TUTTI_FRUTTI_RANGES = {
	rounds: { min: 1, max: 10 },
	/** Categories a round plays, but in `chosen` mode. With more players, the server plays fewer. */
	categoryCount: { min: 4, max: 12 },
	/** In `chosen` mode, the deck's categories picked and the host's own, together. */
	picked: { min: 4, max: 12 },
	/** The host's own categories, in any mode. */
	custom: { min: 0, max: 10 },
	/** The letters in a `custom` set, which has each once at most. */
	customLetters: { min: 5, max: CUSTOM_LETTERS.length },
} as const;

/**
 * A category's name, the host's own (`custom`) or the one a player writes, in characters once its
 * spaces are collapsed and trimmed (`isTuttiFruttiCategoryName`).
 */
export const TUTTI_FRUTTI_CATEGORY_NAME = { min: 2, max: 30 } as const;

const LINK = /@|:\/\/|www\./i;

/**
 * Whether a category's name passes the checks the server's API documents for one: once its spaces
 * are collapsed and trimmed, its length (`TUTTI_FRUTTI_CATEGORY_NAME`), no link or mention, and a
 * letter. A blocked word, or a name the same as another, is the server's to say.
 */
export function isTuttiFruttiCategoryName(name: string): boolean {
	const collapsed = name.replace(/\s+/g, ' ').trim();
	const { min, max } = TUTTI_FRUTTI_CATEGORY_NAME;
	return (
		collapsed.length >= min &&
		collapsed.length <= max &&
		!LINK.test(collapsed) &&
		/[a-zñ]/.test(normalizeTuttiFruttiText(collapsed))
	);
}

/** Tutti Frutti's options, as the room holds them: each one there, defaults filled in. */
export interface TuttiFruttiOptions {
	readonly rounds: number;
	readonly categoryMode: TuttiFruttiCategoryMode;
	/** Categories a round plays, but in `chosen` mode. */
	readonly categoryCount: number;
	/** Ids from the deck, each once at most: what `chosen` mode plays. */
	readonly chosen: readonly string[];
	/** The host's own categories' names: what `chosen` mode plays besides. */
	readonly custom: readonly string[];
	/**
	 * Other categories each round, in `players` and `random` modes: in `players` mode, each round
	 * draws a player's category no round played yet. `classic` and `chosen` modes keep theirs.
	 */
	readonly changeEachRound: boolean;
	readonly letters: TuttiFruttiLetterSet;
	/** The letters of a `custom` set, in either case. */
	readonly customLetters: string;
	/** One of `TUTTI_FRUTTI_WRITE_SECONDS`. */
	readonly writeSec: number;
	readonly bastaMode: TuttiFruttiBastaMode;
	/** Whoever calls ¡Basta! scores nothing that round if half or more of their answers fall. */
	readonly responsibleBasta: boolean;
	/** The only right-letter answer in a category scores double. */
	readonly bonus: boolean;
	/** One of `TUTTI_FRUTTI_TIME_SCALES`. */
	readonly timeScale: number;
	/** The deck deals its gamer categories too, but in `chosen` mode, which plays what's picked. */
	readonly gamer: boolean;
}

/** What every preset leaves at the server's default: all but the rounds, the count and the time. */
const PACE = {
	categoryMode: 'players',
	chosen: [],
	custom: [],
	changeEachRound: true,
	letters: 'classic',
	customLetters: '',
	bastaMode: 'full',
	responsibleBasta: true,
	bonus: true,
	timeScale: 1,
} as const satisfies Omit<TuttiFruttiOptions, 'rounds' | 'categoryCount' | 'writeSec' | 'gamer'>;

/**
 * The presets the server's API suggests, Normal at its defaults, each about
 * `TUTTI_FRUTTI_PRESET_MINUTES` long. Each sets every option but `gamer`, so that picking one sets
 * the game's pace and keeps the gamer categories as they were.
 */
export const TUTTI_FRUTTI_PRESETS = {
	quick: { ...PACE, rounds: 2, categoryCount: 5, writeSec: 60 },
	normal: { ...PACE, rounds: 3, categoryCount: 6, writeSec: 60 },
	long: { ...PACE, rounds: 5, categoryCount: 8, writeSec: 90 },
} as const satisfies Readonly<Record<string, Omit<TuttiFruttiOptions, 'gamer'>>>;

export type TuttiFruttiPreset = keyof typeof TUTTI_FRUTTI_PRESETS;

/** About how long a game at each preset plays, in minutes, as the lobby says it. */
export const TUTTI_FRUTTI_PRESET_MINUTES = {
	quick: 4,
	normal: 6,
	long: 13,
} as const satisfies Readonly<Record<TuttiFruttiPreset, number>>;

// Ids and numbers read as plain strings and numbers, so that a value a newer server takes, such as
// a new category, still reads: only what the app sends is held to the ranges.
const tuttiFruttiOptions: Reader<TuttiFruttiOptions> = object((options) => ({
	rounds: options.required('rounds', number),
	categoryMode: options.required('categoryMode', oneOf(TUTTI_FRUTTI_CATEGORY_MODES)),
	categoryCount: options.required('categoryCount', number),
	chosen: options.required('chosen', arrayOf(string)),
	custom: options.required('custom', arrayOf(string)),
	changeEachRound: options.required('changeEachRound', oneOf([true, false])),
	letters: options.required('letters', oneOf(TUTTI_FRUTTI_LETTER_SETS)),
	customLetters: options.required('customLetters', string),
	writeSec: options.required('writeSec', number),
	bastaMode: options.required('bastaMode', oneOf(TUTTI_FRUTTI_BASTA_MODES)),
	responsibleBasta: options.required('responsibleBasta', oneOf([true, false])),
	bonus: options.required('bonus', oneOf([true, false])),
	timeScale: options.required('timeScale', number),
	gamer: options.required('gamer', oneOf([true, false])),
}));

/**
 * Reads Tutti Frutti's options as the room holds them: a `SelectedGame`'s, or a `game_selected`'s.
 * Throws a ProtocolError when they're off-shape.
 */
export function readTuttiFruttiOptions(options: unknown): TuttiFruttiOptions {
	return tuttiFruttiOptions(options, 'options');
}

type Range = { readonly min: number; readonly max: number };

const whole =
	({ min, max }: Range) =>
	(value: unknown): boolean =>
		Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

const flag = (value: unknown): boolean => typeof value === 'boolean';

const strings = (value: unknown): value is readonly string[] =>
	Array.isArray(value) && value.every((item) => typeof item === 'string');

const once = (values: readonly string[]): boolean => new Set(values).size === values.length;

const DECK: readonly string[] = TUTTI_FRUTTI_DECK;

/** Whether each option's value is one `room.select_game` takes. */
const TAKES: { readonly [Key in keyof TuttiFruttiOptions]: (value: unknown) => boolean } = {
	rounds: whole(TUTTI_FRUTTI_RANGES.rounds),
	categoryMode: among(TUTTI_FRUTTI_CATEGORY_MODES),
	categoryCount: whole(TUTTI_FRUTTI_RANGES.categoryCount),
	chosen: (value) => strings(value) && once(value) && value.every((id) => DECK.includes(id)),
	custom: (value) =>
		strings(value) &&
		value.length <= TUTTI_FRUTTI_RANGES.custom.max &&
		value.every(isTuttiFruttiCategoryName),
	changeEachRound: flag,
	letters: among(TUTTI_FRUTTI_LETTER_SETS),
	customLetters: (value) => {
		if (typeof value !== 'string') return false;
		const letters = [...value.toUpperCase()];
		return once(letters) && letters.every((letter) => CUSTOM_LETTERS.includes(letter));
	},
	writeSec: among(TUTTI_FRUTTI_WRITE_SECONDS),
	bastaMode: among(TUTTI_FRUTTI_BASTA_MODES),
	responsibleBasta: flag,
	bonus: flag,
	timeScale: among(TUTTI_FRUTTI_TIME_SCALES),
	gamer: flag,
};

/**
 * Whether the options, each taken, go together: `chosen` mode plays from 4 to 12 categories, and a
 * `custom` letter set takes at least 5. One left out is at its default.
 */
function together(options: Partial<TuttiFruttiOptions>): boolean {
	const picked = (options.chosen?.length ?? 0) + (options.custom?.length ?? 0);
	const letters = [...(options.customLetters ?? '').toUpperCase()].length;
	return (
		(options.categoryMode !== 'chosen' || whole(TUTTI_FRUTTI_RANGES.picked)(picked)) &&
		(options.letters !== 'custom' || whole(TUTTI_FRUTTI_RANGES.customLetters)(letters))
	);
}

/**
 * Picks Tutti Frutti with these options, from a preset (`TUTTI_FRUTTI_PRESETS`) or field by field:
 * one left out takes its default. Null when one is out of its range, or they don't go together,
 * which the server would refuse.
 */
export function selectTuttiFrutti(
	options: Partial<TuttiFruttiOptions> = {},
): Action<SelectGameErrorCode> | null {
	const sent: Partial<Record<keyof TuttiFruttiOptions, unknown>> = {};
	// Only the options the contract defines go out, each checked.
	for (const key of Object.keys(TAKES) as (keyof TuttiFruttiOptions)[]) {
		const value: unknown = options[key];
		if (value === undefined) continue;
		if (!TAKES[key](value)) return null;
		sent[key] = value;
	}
	if (!together(sent as Partial<TuttiFruttiOptions>)) return null;
	return { ...selectGame('tutti_frutti'), payload: { gameId: 'tutti_frutti', options: sent } };
}
