// What the host may pick for the Impostor, as its lobby offers each choice and names it in the
// player's language: the presets, the categories by pack, the regional words of the room's content
// language, and each timer and count, within the ranges the server's API takes.
import type { en } from '../texts/en';
import {
	IMPOSTOR_AUTO,
	IMPOSTOR_CATEGORIES,
	IMPOSTOR_DISCUSSION_SECONDS,
	IMPOSTOR_MIX,
	IMPOSTOR_PRESETS,
	IMPOSTOR_RANGES,
	IMPOSTOR_REGIONS,
	IMPOSTOR_TIME_SCALES,
	NEUTRAL_REGION,
	type ContentLocale,
	type HideWordMode,
	type ImpostorCategoryId,
	type ImpostorOptions,
	type ImpostorPreset,
} from '@partydita/protocol';

/** One of the game's texts, by its key. */
type TextKey = keyof typeof en;
/** A category's name: none takes a parameter. */
type CategoryKey = Extract<TextKey, `category.${string}`>;
/** A region's name: none takes a parameter. */
type RegionKey = Extract<TextKey, `region.${string}`>;

/** The presets, in the order the lobby offers them. */
export const PRESETS = Object.keys(IMPOSTOR_PRESETS) as readonly ImpostorPreset[];

export const PRESET_NAMES = {
	quick: 'lobby.quick',
	normal: 'lobby.normal',
	long: 'lobby.long',
} as const satisfies Record<ImpostorPreset, TextKey>;

/** The preset whose every option the room's options hold, if any. */
export function presetOf(options: ImpostorOptions): ImpostorPreset | undefined {
	return PRESETS.find((preset) =>
		Object.entries(IMPOSTOR_PRESETS[preset]).every(
			([key, value]) => options[key as keyof ImpostorOptions] === value,
		),
	);
}

/** The rounds a preset plays, or `IMPOSTOR_AUTO`. */
export function presetRounds(preset: ImpostorPreset): number {
	return IMPOSTOR_PRESETS[preset].rounds;
}

export type CategoryPack = keyof typeof IMPOSTOR_CATEGORIES;

/** The categories' packs, in the order the lobby lists them, each by its name. */
export const CATEGORY_PACKS = {
	general: 'option.packGeneral',
	gamer: 'option.packGamer',
	decks: 'option.packDecks',
} as const satisfies Record<CategoryPack, TextKey>;

const CATEGORY_NAMES = {
	[IMPOSTOR_MIX]: 'category.mix',
	animals: 'category.animals',
	fruits_vegetables: 'category.fruits_vegetables',
	food: 'category.food',
	desserts: 'category.desserts',
	drinks: 'category.drinks',
	home_objects: 'category.home_objects',
	kitchen: 'category.kitchen',
	clothing: 'category.clothing',
	jobs: 'category.jobs',
	sports: 'category.sports',
	city_places: 'category.city_places',
	nature: 'category.nature',
	transport: 'category.transport',
	instruments: 'category.instruments',
	school_office: 'category.school_office',
	toys_games: 'category.toys_games',
	fantasy: 'category.fantasy',
	technology: 'category.technology',
	space: 'category.space',
	celebrations: 'category.celebrations',
	sea_beach: 'category.sea_beach',
	body: 'category.body',
	tools: 'category.tools',
	dinosaurs: 'category.dinosaurs',
	health: 'category.health',
	travel: 'category.travel',
	halloween: 'category.halloween',
	cars: 'category.cars',
	places: 'category.places',
	music: 'category.music',
	camping: 'category.camping',
	farm: 'category.farm',
	circus: 'category.circus',
	video_games: 'category.video_games',
	retro_games: 'category.retro_games',
	mobile_games: 'category.mobile_games',
	nintendo: 'category.nintendo',
	game_characters: 'category.game_characters',
	pokemon: 'category.pokemon',
	minecraft: 'category.minecraft',
	game_stuff: 'category.game_stuff',
	gamer_slang: 'category.gamer_slang',
	gaming_gear: 'category.gaming_gear',
	internet: 'category.internet',
	apps: 'category.apps',
	anime: 'category.anime',
	anime_characters: 'category.anime_characters',
	superheroes: 'category.superheroes',
	roblox: 'category.roblox',
	fortnite: 'category.fortnite',
	league_of_legends: 'category.league_of_legends',
	among_us: 'category.among_us',
	zelda: 'category.zelda',
	free_fire: 'category.free_fire',
	clash_royale: 'category.clash_royale',
	valorant: 'category.valorant',
	gta: 'category.gta',
	genshin: 'category.genshin',
} as const satisfies Record<ImpostorCategoryId | typeof IMPOSTOR_MIX, TextKey>;

/**
 * A category's name in the player's language, from the game's own keys: the room's view names it
 * only during play, and in the room's content language. One this app doesn't know, as a newer
 * server's, is "another category".
 */
export function categoryName(id: string): CategoryKey {
	// Only its own keys: a `constructor` category mustn't find Object's.
	return Object.prototype.hasOwnProperty.call(CATEGORY_NAMES, id)
		? CATEGORY_NAMES[id as keyof typeof CATEGORY_NAMES]
		: 'category.other';
}

const REGION_NAMES: Readonly<Record<string, RegionKey>> = {
	AR: 'region.ar',
	CL: 'region.cl',
	CO: 'region.co',
	MX: 'region.mx',
	PE: 'region.pe',
	ES: 'region.es',
	UK: 'region.uk',
} satisfies Record<(typeof IMPOSTOR_REGIONS)[ContentLocale][number], TextKey>;

const NEUTRAL_NAMES = {
	es: 'region.neutralEs',
	en: 'region.neutralEn',
} as const satisfies Record<ContentLocale, TextKey>;

/** The regional words the room's content language has, the neutral ones first. */
export function regionsOf(locale: ContentLocale): readonly string[] {
	return [NEUTRAL_REGION, ...IMPOSTOR_REGIONS[locale]];
}

/**
 * The region the room's options play in its content language: a region of another language plays
 * as the neutral one, as the API says. One this app doesn't know stays as it is.
 */
export function regionPlayed(region: string, locale: ContentLocale): string {
	const otherLanguage = Object.values(IMPOSTOR_REGIONS).some((regions) =>
		(regions as readonly string[]).includes(region),
	);
	return otherLanguage && !regionsOf(locale).includes(region) ? NEUTRAL_REGION : region;
}

/** A region's name in the player's language, the neutral one by the room's content language. */
export function regionName(region: string, locale: ContentLocale): RegionKey {
	if (region === NEUTRAL_REGION) return NEUTRAL_NAMES[locale];
	return Object.prototype.hasOwnProperty.call(REGION_NAMES, region)
		? (REGION_NAMES[region] ?? 'region.other')
		: 'region.other';
}

export const HIDE_WORD_NAMES = {
	auto: 'option.hideAuto',
	on: 'option.hideOn',
	off: 'option.hideOff',
} as const satisfies Record<HideWordMode, TextKey>;

/** Whole numbers from a range's `min` up by `step`, and its `max`. */
function steps({ min, max }: { readonly min: number; readonly max: number }, step: number) {
	const values: number[] = [];
	for (let value = min; value < max; value += step) values.push(value);
	values.push(max);
	return values;
}

// Seconds go by tens, few enough to fit a phone's line or two.
const SECONDS_STEP = 10;

export const ROUND_CHOICES: readonly number[] = [
	IMPOSTOR_AUTO,
	...steps(IMPOSTOR_RANGES.rounds, 1),
];
export const LAP_CHOICES: readonly number[] = [IMPOSTOR_AUTO, ...steps(IMPOSTOR_RANGES.laps, 1)];
export const TURN_CHOICES: readonly number[] = [
	IMPOSTOR_AUTO,
	...steps(IMPOSTOR_RANGES.turnSec, SECONDS_STEP),
];
export const VOTE_CHOICES: readonly number[] = steps(IMPOSTOR_RANGES.voteSec, SECONDS_STEP);
export const DISCUSSION_CHOICES: readonly number[] = IMPOSTOR_DISCUSSION_SECONDS;
export const SCALE_CHOICES: readonly number[] = IMPOSTOR_TIME_SCALES;

/** Each pack's categories, by their ids. */
export const PACK_CATEGORIES: Readonly<Record<CategoryPack, readonly string[]>> =
	IMPOSTOR_CATEGORIES;

/**
 * The choices, with the value the room holds among them, in order, when it isn't one of them: a
 * default between two steps, or one a newer server takes, still shows as picked.
 */
export function withHeld<Value extends string | number>(
	choices: readonly Value[],
	held: Value | undefined,
): readonly Value[] {
	if (held === undefined || choices.includes(held)) return choices;
	if (typeof held === 'string') return [...choices, held];
	return [...choices, held].sort((a, b) => (a as number) - (b as number));
}
