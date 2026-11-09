// Hidden Word's options: what the host may pick for it in the lobby, the presets the app offers,
// and the options as the room holds them.
import { number, object, type Reader } from './parse';
import { selectGame, type Action, type SelectGameErrorCode } from './roomActions';

/**
 * For `turnSec`: the automatic turn, whose length the server picks by how many started the word,
 * up to `autoMaxSec`. The turn's deadline carries it.
 */
export const HIDDEN_WORD_AUTO = 0;

/**
 * The range `room.select_game` takes for the number of words, as the server's API documents it:
 * it refuses a value outside it with `bad_options`, so `selectHiddenWord` never sends one. A whole
 * number from `min` to `max`.
 */
export const HIDDEN_WORD_RANGES = {
	words: { min: 1, max: 10 },
} as const;

/** The turn's lengths, in seconds, or `HIDDEN_WORD_AUTO`. */
export const HIDDEN_WORD_TURN_SECONDS = [HIDDEN_WORD_AUTO, 10, 15, 20, 30] as const;

/** The longest an automatic turn may be, in seconds. */
export const HIDDEN_WORD_AUTO_MAX_SECONDS = [10, 15] as const;

/** Hidden Word's options, as the room holds them: each one there, defaults filled in. */
export interface HiddenWordOptions {
	/** Words in the game, each one round. */
	readonly words: number;
	/** One of `HIDDEN_WORD_TURN_SECONDS`. */
	readonly turnSec: number;
	/** One of `HIDDEN_WORD_AUTO_MAX_SECONDS`. No preset and no lobby control sets it. */
	readonly autoMaxSec: number;
}

/**
 * The presets the app offers, each about `HIDDEN_WORD_PRESET_MINUTES` long. Each sets the words and
 * automatic turns: every option the lobby offers, so the held options alone tell which one matches.
 */
export const HIDDEN_WORD_PRESETS = {
	quick: { words: 3, turnSec: HIDDEN_WORD_AUTO },
	normal: { words: 5, turnSec: HIDDEN_WORD_AUTO },
	long: { words: 8, turnSec: HIDDEN_WORD_AUTO },
} as const satisfies Readonly<Record<string, Partial<HiddenWordOptions>>>;

export type HiddenWordPreset = keyof typeof HIDDEN_WORD_PRESETS;

/** About how long a game at each preset plays, in minutes, as the lobby says it. */
export const HIDDEN_WORD_PRESET_MINUTES = {
	quick: 3,
	normal: 5,
	long: 8,
} as const satisfies Readonly<Record<HiddenWordPreset, number>>;

// Read as plain numbers, so that a value a newer server takes still reads: only what the app sends
// is held to the ranges.
const hiddenWordOptions: Reader<HiddenWordOptions> = object((options) => ({
	words: options.required('words', number),
	turnSec: options.required('turnSec', number),
	autoMaxSec: options.required('autoMaxSec', number),
}));

/**
 * Reads Hidden Word's options as the room holds them: a `SelectedGame`'s, or a `game_selected`'s.
 * Throws a ProtocolError when they're off-shape.
 */
export function readHiddenWordOptions(options: unknown): HiddenWordOptions {
	return hiddenWordOptions(options, 'options');
}

const among =
	(values: readonly unknown[]) =>
	(value: unknown): boolean =>
		values.includes(value);

/** Whether each option's value is one `room.select_game` takes. */
const TAKES: { readonly [Key in keyof HiddenWordOptions]: (value: unknown) => boolean } = {
	words: (value) =>
		Number.isInteger(value) &&
		(value as number) >= HIDDEN_WORD_RANGES.words.min &&
		(value as number) <= HIDDEN_WORD_RANGES.words.max,
	turnSec: among(HIDDEN_WORD_TURN_SECONDS),
	autoMaxSec: among(HIDDEN_WORD_AUTO_MAX_SECONDS),
};

/**
 * Picks Hidden Word with these options, from a preset (`HIDDEN_WORD_PRESETS`) or field by field: one
 * left out takes its default. Null when one is out of its range, which the server would refuse.
 */
export function selectHiddenWord(
	options: Partial<HiddenWordOptions> = {},
): Action<SelectGameErrorCode> | null {
	const sent: Partial<Record<keyof HiddenWordOptions, unknown>> = {};
	// Only the options the contract defines go out, each checked.
	for (const key of Object.keys(TAKES) as (keyof HiddenWordOptions)[]) {
		const value: unknown = options[key];
		if (value === undefined) continue;
		if (!TAKES[key](value)) return null;
		sent[key] = value;
	}
	return { ...selectGame('hidden_word'), payload: { gameId: 'hidden_word', options: sent } };
}
