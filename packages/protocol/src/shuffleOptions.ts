// The Zapping's options: what the host may pick for it in the lobby, the games its wheel can pick,
// the presets the app offers, and the options as the room holds them.
import type { SelectableGameId } from './games';
import { arrayOf, number, object, oneOf, string, type Reader } from './parse';
import { selectGame, type Action, type SelectGameErrorCode } from './roomActions';

/**
 * The games the wheel can pick, as the server's API lists them, in the wheel's order, which is also
 * the order of the view's `pool`. The option `games` names only these: a retired game is never
 * one of them.
 */
export const SHUFFLE_WHEEL = [
	'impostor',
	'tutti_frutti',
	'rate',
	'dilemma',
	'hidden_word',
	'quiz',
	'twenty_one',
	'doodle_chain',
	'cambio',
] as const satisfies readonly SelectableGameId[];

export type ShuffleWheelGame = (typeof SHUFFLE_WHEEL)[number];

/**
 * The ranges `room.select_game` takes, as the server's API documents them: it refuses a value
 * outside them with `bad_options`, so `selectShuffle` never sends one.
 * - `stages`: the rounds, a whole number from `min` to `max`.
 * - `games`: none, for all of them, or at least `min` of the wheel's.
 */
export const SHUFFLE_RANGES = {
	stages: { min: 2, max: 12 },
	games: { min: 2 },
} as const;

/** The Zapping's options, as the room holds them: each one there, defaults filled in. */
export interface ShuffleOptions {
	/** Rounds in the match. */
	readonly stages: number;
	/**
	 * The games that may come up, ids from `SHUFFLE_WHEEL`, each once at most; none means all of
	 * them. Kept as plain strings, so that a newer one still reads.
	 */
	readonly games: readonly string[];
	/** The last round's match points count double. */
	readonly doubleLast: boolean;
}

/**
 * The presets the server's API suggests, Normal at its defaults, each about
 * `SHUFFLE_PRESET_MINUTES` long. Each sets every option, so the held options alone tell which one
 * matches.
 */
export const SHUFFLE_PRESETS = {
	quick: { stages: 2, games: [], doubleLast: false },
	normal: { stages: 5, games: [], doubleLast: true },
	long: { stages: 10, games: [], doubleLast: true },
} as const satisfies Readonly<Record<string, ShuffleOptions>>;

export type ShufflePreset = keyof typeof SHUFFLE_PRESETS;

/** About how long a match at each preset plays, in minutes, as the lobby says it. */
export const SHUFFLE_PRESET_MINUTES = {
	quick: 2,
	normal: 5,
	long: 10,
} as const satisfies Readonly<Record<ShufflePreset, number>>;

// Ids and numbers read as plain strings and numbers, so that a value a newer server takes, such as
// a new game on the wheel, still reads: only what the app sends is held to the ranges.
const shuffleOptions: Reader<ShuffleOptions> = object((options) => ({
	stages: options.required('stages', number),
	games: options.required('games', arrayOf(string)),
	doubleLast: options.required('doubleLast', oneOf([true, false])),
}));

/**
 * Reads the Zapping's options as the room holds them: a `SelectedGame`'s, or a `game_selected`'s.
 * Throws a ProtocolError when they're off-shape.
 */
export function readShuffleOptions(options: unknown): ShuffleOptions {
	return shuffleOptions(options, 'options');
}

const WHEEL: readonly unknown[] = SHUFFLE_WHEEL;

/** Whether each option's value is one `room.select_game` takes. */
const TAKES: { readonly [Key in keyof ShuffleOptions]: (value: unknown) => boolean } = {
	stages: (value) =>
		Number.isInteger(value) &&
		(value as number) >= SHUFFLE_RANGES.stages.min &&
		(value as number) <= SHUFFLE_RANGES.stages.max,
	games: (value) =>
		Array.isArray(value) &&
		(value.length === 0 || value.length >= SHUFFLE_RANGES.games.min) &&
		new Set(value).size === value.length &&
		value.every((id) => WHEEL.includes(id)),
	doubleLast: (value) => typeof value === 'boolean',
};

/**
 * Picks the Zapping with these options, from a preset (`SHUFFLE_PRESETS`) or field by field: one
 * left out takes its default. Null when one is out of its range, which the server would refuse.
 */
export function selectShuffle(
	options: Partial<ShuffleOptions> = {},
): Action<SelectGameErrorCode> | null {
	const sent: Partial<Record<keyof ShuffleOptions, unknown>> = {};
	// Only the options the contract defines go out, each checked.
	for (const key of Object.keys(TAKES) as (keyof ShuffleOptions)[]) {
		const value: unknown = options[key];
		if (value === undefined) continue;
		if (!TAKES[key](value)) return null;
		sent[key] = value;
	}
	return { ...selectGame('shuffle'), payload: { gameId: 'shuffle', options: sent } };
}
