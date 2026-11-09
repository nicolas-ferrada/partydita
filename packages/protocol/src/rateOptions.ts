// Rate's options: what the host may pick for it in the lobby, the presets the app offers, and the
// options as the room holds them.
import { among, number, object, type Reader } from './parse';
import { selectGame, type Action, type SelectGameErrorCode } from './roomActions';

/**
 * The range `room.select_game` takes for the number of rounds, as the server's API documents it:
 * it refuses a value outside it with `bad_options`, so `selectRate` never sends one. A whole number
 * from `min` to `max`.
 */
export const RATE_RANGES = {
	rounds: { min: 1, max: 8 },
} as const;

/** The time to write the but, in seconds (`writeSec`). */
export const RATE_WRITE_SECONDS = [30, 45, 60, 90] as const;

/** The time to guess each but, in seconds (`rateSec`). */
export const RATE_GUESS_SECONDS = [8, 12, 15, 20] as const;

/** How long each but's reveal stays on screen, in seconds (`revealSec`). */
export const RATE_REVEAL_SECONDS = [3, 5] as const;

/** How long the round's result stays on screen, in seconds (`resultSec`). */
export const RATE_RESULT_SECONDS = [5, 10] as const;

/** Rate's options, as the room holds them: each one there, defaults filled in. */
export interface RateOptions {
	/** Rounds in the game, each with a but from every player. */
	readonly rounds: number;
	/** One of `RATE_WRITE_SECONDS`. */
	readonly writeSec: number;
	/** One of `RATE_GUESS_SECONDS`. */
	readonly rateSec: number;
	/** One of `RATE_REVEAL_SECONDS`. No preset sets it. */
	readonly revealSec: number;
	/** One of `RATE_RESULT_SECONDS`. No preset sets it. */
	readonly resultSec: number;
}

/**
 * The presets the server's API suggests, Normal at its defaults, each about `RATE_PRESET_MINUTES`
 * long. Each sets the rounds and both times, and leaves the reveal's and the result's at the
 * server's defaults.
 */
export const RATE_PRESETS = {
	quick: { rounds: 1, writeSec: 45, rateSec: 15 },
	normal: { rounds: 2, writeSec: 45, rateSec: 15 },
	long: { rounds: 5, writeSec: 45, rateSec: 15 },
} as const satisfies Readonly<Record<string, Partial<RateOptions>>>;

export type RatePreset = keyof typeof RATE_PRESETS;

/** About how long a game at each preset plays, in minutes, as the lobby says it. */
export const RATE_PRESET_MINUTES = {
	quick: 3,
	normal: 5,
	long: 12,
} as const satisfies Readonly<Record<RatePreset, number>>;

// Read as plain numbers, so that a value a newer server takes still reads: only what the app sends
// is held to the ranges.
const rateOptions: Reader<RateOptions> = object((options) => ({
	rounds: options.required('rounds', number),
	writeSec: options.required('writeSec', number),
	rateSec: options.required('rateSec', number),
	revealSec: options.required('revealSec', number),
	resultSec: options.required('resultSec', number),
}));

/**
 * Reads Rate's options as the room holds them: a `SelectedGame`'s, or a `game_selected`'s. Throws
 * a ProtocolError when they're off-shape.
 */
export function readRateOptions(options: unknown): RateOptions {
	return rateOptions(options, 'options');
}

/** Whether each option's value is one `room.select_game` takes. */
const TAKES: { readonly [Key in keyof RateOptions]: (value: unknown) => boolean } = {
	rounds: (value) =>
		Number.isInteger(value) &&
		(value as number) >= RATE_RANGES.rounds.min &&
		(value as number) <= RATE_RANGES.rounds.max,
	writeSec: among(RATE_WRITE_SECONDS),
	rateSec: among(RATE_GUESS_SECONDS),
	revealSec: among(RATE_REVEAL_SECONDS),
	resultSec: among(RATE_RESULT_SECONDS),
};

/**
 * Picks Rate with these options, from a preset (`RATE_PRESETS`) or field by field: one left out
 * takes its default. Null when one is out of its range, which the server would refuse.
 */
export function selectRate(options: Partial<RateOptions> = {}): Action<SelectGameErrorCode> | null {
	const sent: Partial<Record<keyof RateOptions, unknown>> = {};
	// Only the options the contract defines go out, each checked.
	for (const key of Object.keys(TAKES) as (keyof RateOptions)[]) {
		const value: unknown = options[key];
		if (value === undefined) continue;
		if (!TAKES[key](value)) return null;
		sent[key] = value;
	}
	return { ...selectGame('rate'), payload: { gameId: 'rate', options: sent } };
}
