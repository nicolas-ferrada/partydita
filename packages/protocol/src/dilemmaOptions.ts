// Dilemma's options: what the host may pick for it in the lobby, the presets the app offers, and the
// options as the room holds them.
import { among, number, object, type Reader } from './parse';
import { selectGame, type Action, type SelectGameErrorCode } from './roomActions';

/**
 * The range `room.select_game` takes for the number of dilemmas, as the server's API documents it:
 * it refuses a value outside it with `bad_options`, so `selectDilemma` never sends one. A whole
 * number from `min` to `max`.
 */
export const DILEMMA_RANGES = {
	dilemmas: { min: 1, max: 20 },
} as const;

/** The numbers of dilemmas the official lobby offers, as the server's API says it does. */
export const DILEMMA_COUNT_CHOICES = [5, 10, 15, 20] as const;

/** The time to pick each dilemma, in seconds. */
export const DILEMMA_PICK_SECONDS = [10, 12, 15, 20, 30] as const;

/** Dilemma's options, as the room holds them: each one there, defaults filled in. */
export interface DilemmaOptions {
	/** Dilemmas in the game. */
	readonly dilemmas: number;
	/** One of `DILEMMA_PICK_SECONDS`. */
	readonly pickSec: number;
}

/** What every preset leaves at the server's default: the time to pick. */
const PACE = {
	pickSec: 15,
} as const satisfies Omit<DilemmaOptions, 'dilemmas'>;

/**
 * The presets the server's API suggests, Normal at its defaults, each about
 * `DILEMMA_PRESET_MINUTES` long. Each sets both options, so the held options alone tell which one
 * matches.
 */
export const DILEMMA_PRESETS = {
	quick: { ...PACE, dilemmas: 5 },
	normal: { ...PACE, dilemmas: 10 },
	long: { ...PACE, dilemmas: 15 },
} as const satisfies Readonly<Record<string, DilemmaOptions>>;

export type DilemmaPreset = keyof typeof DILEMMA_PRESETS;

/** About how long a game at each preset plays, in minutes, as the lobby says it. */
export const DILEMMA_PRESET_MINUTES = {
	quick: 2,
	normal: 3,
	long: 5,
} as const satisfies Readonly<Record<DilemmaPreset, number>>;

// Read as plain numbers, so that a value a newer server takes still reads: only what the app sends
// is held to the ranges.
const dilemmaOptions: Reader<DilemmaOptions> = object((options) => ({
	dilemmas: options.required('dilemmas', number),
	pickSec: options.required('pickSec', number),
}));

/**
 * Reads Dilemma's options as the room holds them: a `SelectedGame`'s, or a `game_selected`'s.
 * Throws a ProtocolError when they're off-shape.
 */
export function readDilemmaOptions(options: unknown): DilemmaOptions {
	return dilemmaOptions(options, 'options');
}

/** Whether each option's value is one `room.select_game` takes. */
const TAKES: { readonly [Key in keyof DilemmaOptions]: (value: unknown) => boolean } = {
	dilemmas: (value) =>
		Number.isInteger(value) &&
		(value as number) >= DILEMMA_RANGES.dilemmas.min &&
		(value as number) <= DILEMMA_RANGES.dilemmas.max,
	pickSec: among(DILEMMA_PICK_SECONDS),
};

/**
 * Picks Dilemma with these options, from a preset (`DILEMMA_PRESETS`) or field by field: one left
 * out takes its default. Null when one is out of its range, which the server would refuse.
 */
export function selectDilemma(
	options: Partial<DilemmaOptions> = {},
): Action<SelectGameErrorCode> | null {
	const sent: Partial<Record<keyof DilemmaOptions, unknown>> = {};
	// Only the options the contract defines go out, each checked.
	for (const key of Object.keys(TAKES) as (keyof DilemmaOptions)[]) {
		const value: unknown = options[key];
		if (value === undefined) continue;
		if (!TAKES[key](value)) return null;
		sent[key] = value;
	}
	return { ...selectGame('dilemma'), payload: { gameId: 'dilemma', options: sent } };
}
