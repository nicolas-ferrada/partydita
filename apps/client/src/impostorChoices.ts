// What the host may pick for the Impostor, as its lobby offers each choice and names it in the
// player's language: the presets, the categories by pack, the regional words of the room's content
// language, and each timer and count, within the ranges the server's API takes.
import type { MessageKey } from '@partydita/core';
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

/** The presets, in the order the lobby offers them. */
export const PRESETS = Object.keys(IMPOSTOR_PRESETS) as readonly ImpostorPreset[];

export const PRESET_NAMES = {
	quick: 'lobby.quick',
	normal: 'lobby.normal',
	long: 'lobby.long',
} as const satisfies Record<ImpostorPreset, MessageKey>;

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
	general: 'impostor.packGeneral',
	gamer: 'impostor.packGamer',
	decks: 'impostor.packDecks',
} as const satisfies Record<CategoryPack, MessageKey>;

const CATEGORY_NAMES = {
	[IMPOSTOR_MIX]: 'impostor.category.mix',
	animals: 'impostor.category.animals',
	fruits_vegetables: 'impostor.category.fruits_vegetables',
	food: 'impostor.category.food',
	desserts: 'impostor.category.desserts',
	drinks: 'impostor.category.drinks',
	home_objects: 'impostor.category.home_objects',
	kitchen: 'impostor.category.kitchen',
	clothing: 'impostor.category.clothing',
	jobs: 'impostor.category.jobs',
	sports: 'impostor.category.sports',
	city_places: 'impostor.category.city_places',
	nature: 'impostor.category.nature',
	transport: 'impostor.category.transport',
	instruments: 'impostor.category.instruments',
	school_office: 'impostor.category.school_office',
	toys_games: 'impostor.category.toys_games',
	fantasy: 'impostor.category.fantasy',
	technology: 'impostor.category.technology',
	space: 'impostor.category.space',
	celebrations: 'impostor.category.celebrations',
	sea_beach: 'impostor.category.sea_beach',
	body: 'impostor.category.body',
	tools: 'impostor.category.tools',
	dinosaurs: 'impostor.category.dinosaurs',
	health: 'impostor.category.health',
	travel: 'impostor.category.travel',
	halloween: 'impostor.category.halloween',
	cars: 'impostor.category.cars',
	places: 'impostor.category.places',
	music: 'impostor.category.music',
	camping: 'impostor.category.camping',
	farm: 'impostor.category.farm',
	circus: 'impostor.category.circus',
	video_games: 'impostor.category.video_games',
	retro_games: 'impostor.category.retro_games',
	mobile_games: 'impostor.category.mobile_games',
	nintendo: 'impostor.category.nintendo',
	game_characters: 'impostor.category.game_characters',
	pokemon: 'impostor.category.pokemon',
	minecraft: 'impostor.category.minecraft',
	game_stuff: 'impostor.category.game_stuff',
	gamer_slang: 'impostor.category.gamer_slang',
	gaming_gear: 'impostor.category.gaming_gear',
	internet: 'impostor.category.internet',
	apps: 'impostor.category.apps',
	anime: 'impostor.category.anime',
	anime_characters: 'impostor.category.anime_characters',
	superheroes: 'impostor.category.superheroes',
	roblox: 'impostor.category.roblox',
	fortnite: 'impostor.category.fortnite',
	league_of_legends: 'impostor.category.league_of_legends',
	among_us: 'impostor.category.among_us',
	zelda: 'impostor.category.zelda',
	free_fire: 'impostor.category.free_fire',
	clash_royale: 'impostor.category.clash_royale',
	valorant: 'impostor.category.valorant',
	gta: 'impostor.category.gta',
	genshin: 'impostor.category.genshin',
} as const satisfies Record<ImpostorCategoryId | typeof IMPOSTOR_MIX, MessageKey>;

/**
 * A category's name in the player's language, from the app's own keys: the room's view names it
 * only during play, and in the room's content language. One this app doesn't know, as a newer
 * server's, is "another category".
 */
export function categoryName(id: string): MessageKey {
	// Only its own keys: a `constructor` category mustn't find Object's.
	return Object.prototype.hasOwnProperty.call(CATEGORY_NAMES, id)
		? CATEGORY_NAMES[id as keyof typeof CATEGORY_NAMES]
		: 'impostor.category.other';
}

const REGION_NAMES: Readonly<Record<string, MessageKey>> = {
	AR: 'impostor.region.ar',
	CL: 'impostor.region.cl',
	CO: 'impostor.region.co',
	MX: 'impostor.region.mx',
	PE: 'impostor.region.pe',
	ES: 'impostor.region.es',
	UK: 'impostor.region.uk',
} satisfies Record<(typeof IMPOSTOR_REGIONS)[ContentLocale][number], MessageKey>;

const NEUTRAL_NAMES = {
	es: 'impostor.region.neutralEs',
	en: 'impostor.region.neutralEn',
} as const satisfies Record<ContentLocale, MessageKey>;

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
export function regionName(region: string, locale: ContentLocale): MessageKey {
	if (region === NEUTRAL_REGION) return NEUTRAL_NAMES[locale];
	return Object.prototype.hasOwnProperty.call(REGION_NAMES, region)
		? (REGION_NAMES[region] ?? 'impostor.region.other')
		: 'impostor.region.other';
}

export const HIDE_WORD_NAMES = {
	auto: 'impostor.hideAuto',
	on: 'impostor.hideOn',
	off: 'impostor.hideOff',
} as const satisfies Record<HideWordMode, MessageKey>;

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
