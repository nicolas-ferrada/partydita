// What the host may pick for the Impostor, as the production client's lobby offers each choice and
// names it in the player's language: the pace, the regional words of the room's content language,
// the categories with their icons, and the rounds, discussion, vote and timers, within the ranges
// the server's API takes. A pace sets every option but the words' region and the gamer categories,
// and "Custom" shows once an option it sets differs from what the room held after the last pace
// this device set.
import type { IconShape, Pace } from '@partydita/game-kit';
import {
	IMPOSTOR_AUTO,
	IMPOSTOR_DISCUSSION_SECONDS,
	IMPOSTOR_MIX,
	IMPOSTOR_PRESET_MINUTES,
	IMPOSTOR_PRESETS,
	IMPOSTOR_RANGES,
	IMPOSTOR_REGIONS,
	IMPOSTOR_TIME_SCALES,
	NEUTRAL_REGION,
	type ContentLocale,
	type ImpostorCategoryId,
	type ImpostorOptions,
} from '@partydita/protocol';
import { CATEGORY_ICONS, OTHER_CATEGORY } from '../icons';
import type { en } from '../texts/en';

/** One of the game's texts, by its key. */
type TextKey = keyof typeof en;
/** A category's name: none takes a parameter. */
type CategoryKey = Extract<TextKey, `category.${string}`>;
/** A region's name: none takes a parameter. */
type RegionKey = Extract<TextKey, `region.${string}`>;

/** About how long each pace plays, in minutes. */
export const PACE_MINUTES: Readonly<Record<Pace, number>> = IMPOSTOR_PRESET_MINUTES;

/**
 * What a pace sends: its rounds, with the words' region and the gamer categories as the room holds
 * them, since a pace leaves those two alone. Every option it leaves out takes its default.
 */
export function paceChange(
	pace: Pace,
	held: ImpostorOptions | undefined,
): Partial<ImpostorOptions> {
	return {
		...IMPOSTOR_PRESETS[pace],
		...(held ? { region: held.region, gamer: held.gamer } : {}),
	};
}

/** The options a pace sets besides the rounds, which are the same for every pace. */
const SET_BY_PACE = [
	'category',
	'laps',
	'turnSec',
	'discussionSec',
	'voteSec',
	'timeScale',
	'hideWord',
] as const satisfies readonly (keyof ImpostorOptions)[];

/** The options a pace set besides the rounds, as the room held them after it. */
export type PaceDefaults = Pick<ImpostorOptions, (typeof SET_BY_PACE)[number]>;

/** What the room holds after a pace, besides its rounds, to tell "Custom" from it later. */
export function paceDefaultsOf(options: ImpostorOptions): PaceDefaults {
	return Object.fromEntries(SET_BY_PACE.map((key) => [key, options[key]])) as PaceDefaults;
}

/** A pace's defaults as this device kept them, or undefined for none or any that don't read. */
export function readPaceDefaults(kept: string | undefined): PaceDefaults | undefined {
	if (kept === undefined) return undefined;
	try {
		const read: unknown = JSON.parse(kept);
		if (typeof read !== 'object' || read === null) return undefined;
		const record = read as Record<string, unknown>;
		return SET_BY_PACE.every((key) => key in record) ? (read as PaceDefaults) : undefined;
	} catch {
		return undefined;
	}
}

/**
 * The pace the room's options match, or null for "Custom": the one whose rounds they hold, so long
 * as every other option a pace sets is as it was after the last pace this device set. Without one,
 * as on another device or for everyone but the host, the rounds alone say it.
 */
export function paceOf(options: ImpostorOptions, defaults: PaceDefaults | undefined): Pace | null {
	const pace = (Object.keys(IMPOSTOR_PRESETS) as Pace[]).find(
		(each) => IMPOSTOR_PRESETS[each].rounds === options.rounds,
	);
	if (pace === undefined) return null;
	return defaults === undefined || SET_BY_PACE.every((key) => options[key] === defaults[key])
		? pace
		: null;
}

/** The categories in the order the production client lists them, after the mix. */
export const CATEGORY_ORDER = [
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
	'body',
	'tools',
	'dinosaurs',
	'health',
	'travel',
	'roblox',
	'fortnite',
	'league_of_legends',
	'among_us',
	'zelda',
	'halloween',
	'cars',
	'places',
	'music',
	'free_fire',
	'clash_royale',
	'valorant',
	'gta',
	'genshin',
	'camping',
	'farm',
	'circus',
] as const satisfies readonly ImpostorCategoryId[];

/** Every category the host may pick, the mix first. */
export const CATEGORY_CHOICES: readonly string[] = [IMPOSTOR_MIX, ...CATEGORY_ORDER];

/**
 * A category's name in the player's language, from the game's own keys: the room's view names it
 * only during play, and in the room's content language. One this app doesn't know, as a newer
 * server's, is "another category".
 */
export function categoryName(id: string): CategoryKey {
	return isCategory(id) ? (`category.${id}` satisfies CategoryKey) : 'category.other';
}

/** Whether `id` is one of the categories this app knows, the mix included. */
function isCategory(id: string): id is ImpostorCategoryId | typeof IMPOSTOR_MIX {
	return (CATEGORY_CHOICES as readonly string[]).includes(id);
}

/** A category's icon, as the production client draws it, by its id. */
export function categoryIcon(id: string): IconShape {
	return Object.prototype.hasOwnProperty.call(CATEGORY_ICONS, id)
		? CATEGORY_ICONS[id as ImpostorCategoryId]
		: OTHER_CATEGORY;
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

/** Every count of rounds the host may step through: the server's own pick first. */
export const ROUND_CHOICES: readonly number[] = [
	IMPOSTOR_AUTO,
	...Array.from(
		{ length: IMPOSTOR_RANGES.rounds.max - IMPOSTOR_RANGES.rounds.min + 1 },
		(_, i) => IMPOSTOR_RANGES.rounds.min + i,
	),
];

export const DISCUSSION_CHOICES: readonly number[] = IMPOSTOR_DISCUSSION_SECONDS;

/** The vote's lengths the production client offers, each within the range the room takes. */
export const VOTE_CHOICES: readonly number[] = [20, 30, 45, 60].filter(
	(seconds) => seconds >= IMPOSTOR_RANGES.voteSec.min && seconds <= IMPOSTOR_RANGES.voteSec.max,
);

export const SCALE_CHOICES: readonly number[] = IMPOSTOR_TIME_SCALES;

/** Each scale of the timers by its name: normal, half as long again, or twice as long. */
export const SCALE_NAMES: Readonly<
	Record<number, 'option.timersNormal' | 'option.timersHalf' | 'option.timersDouble'>
> = {
	1: 'option.timersNormal',
	1.5: 'option.timersHalf',
	2: 'option.timersDouble',
};

/**
 * The choices, with the value the room holds among them, at the end, when it isn't one of them: one
 * a newer server takes, as a category, still shows as picked.
 */
export function withHeld<Value>(
	choices: readonly Value[],
	held: Value | undefined,
): readonly Value[] {
	return held === undefined || choices.includes(held) ? choices : [...choices, held];
}
