// 21's options: what the host may pick for it in the lobby, the presets the app offers, and the
// options as the room holds them.
import { among, number, object, oneOf, type Reader } from './parse';
import { selectGame, type Action, type SelectGameErrorCode } from './roomActions';

/**
 * The range `room.select_game` takes for the number of hands, as the server's API documents it:
 * it refuses a value outside it with `bad_options`, so `selectTwentyOne` never sends one. A whole
 * number from `min` to `max`.
 */
export const TWENTY_ONE_RANGES = {
	hands: { min: 1, max: 15 },
} as const;

/** The time to decide in each hand, in seconds, shared by every decision of that hand. */
export const TWENTY_ONE_DECIDE_SECONDS = [10, 15, 20, 30] as const;

/** 21's options, as the room holds them: each one there, defaults filled in. */
export interface TwentyOneOptions {
	/** Hands in the game. */
	readonly hands: number;
	/** One of `TWENTY_ONE_DECIDE_SECONDS`. */
	readonly decideSec: number;
	/** The last hand counts double, when the game has more than one. */
	readonly doubleLast: boolean;
}

/** What every preset leaves at the server's default: the doubled last hand. */
const PACE = {
	doubleLast: true,
} as const satisfies Omit<TwentyOneOptions, 'hands' | 'decideSec'>;

/**
 * The presets the server's API suggests, Normal at its defaults, each about
 * `TWENTY_ONE_PRESET_MINUTES` long. Each sets all three options, so the held options alone tell
 * which one matches.
 */
export const TWENTY_ONE_PRESETS = {
	quick: { ...PACE, hands: 5, decideSec: 15 },
	normal: { ...PACE, hands: 10, decideSec: 20 },
	long: { ...PACE, hands: 15, decideSec: 20 },
} as const satisfies Readonly<Record<string, TwentyOneOptions>>;

export type TwentyOnePreset = keyof typeof TWENTY_ONE_PRESETS;

/** About how long a game at each preset plays, in minutes, as the lobby says it. */
export const TWENTY_ONE_PRESET_MINUTES = {
	quick: 2,
	normal: 4,
	long: 6,
} as const satisfies Readonly<Record<TwentyOnePreset, number>>;

/**
 * The numbers of hands the lobby offers: the presets' own, from fewest to most. The server's API
 * documents no list of its own for them.
 */
export const TWENTY_ONE_HAND_CHOICES: readonly number[] = Object.values(TWENTY_ONE_PRESETS)
	.map((preset) => preset.hands)
	.sort((a, b) => a - b);

const flag = oneOf([true, false]);

// Read as plain numbers, so that a value a newer server takes still reads: only what the app sends
// is held to the ranges.
const twentyOneOptions: Reader<TwentyOneOptions> = object((options) => ({
	hands: options.required('hands', number),
	decideSec: options.required('decideSec', number),
	doubleLast: options.required('doubleLast', flag),
}));

/**
 * Reads 21's options as the room holds them: a `SelectedGame`'s, or a `game_selected`'s. Throws a
 * ProtocolError when they're off-shape.
 */
export function readTwentyOneOptions(options: unknown): TwentyOneOptions {
	return twentyOneOptions(options, 'options');
}

/** Whether each option's value is one `room.select_game` takes. */
const TAKES: { readonly [Key in keyof TwentyOneOptions]: (value: unknown) => boolean } = {
	hands: (value) =>
		Number.isInteger(value) &&
		(value as number) >= TWENTY_ONE_RANGES.hands.min &&
		(value as number) <= TWENTY_ONE_RANGES.hands.max,
	decideSec: among(TWENTY_ONE_DECIDE_SECONDS),
	doubleLast: (value) => typeof value === 'boolean',
};

/**
 * Picks 21 with these options, from a preset (`TWENTY_ONE_PRESETS`) or field by field: one left
 * out takes its default. Null when one is out of its range, which the server would refuse.
 */
export function selectTwentyOne(
	options: Partial<TwentyOneOptions> = {},
): Action<SelectGameErrorCode> | null {
	const sent: Partial<Record<keyof TwentyOneOptions, unknown>> = {};
	// Only the options the contract defines go out, each checked.
	for (const key of Object.keys(TAKES) as (keyof TwentyOneOptions)[]) {
		const value: unknown = options[key];
		if (value === undefined) continue;
		if (!TAKES[key](value)) return null;
		sent[key] = value;
	}
	return { ...selectGame('twenty_one'), payload: { gameId: 'twenty_one', options: sent } };
}
