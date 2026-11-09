// Hidden Word's options as the room's lobby holds them, the pace they match, and a change to them as
// an action. What the host changes goes to the room built from the options the room holds, since
// one left out would take its default. A pace sets every option the lobby offers, so the options
// the room holds alone say which pace they match, or "Custom".
import type { LobbySnapshot, Pace } from '@partydita/game-kit';
import {
	HIDDEN_WORD_PRESET_MINUTES,
	HIDDEN_WORD_PRESETS,
	readHiddenWordOptions,
	selectHiddenWord,
	type Action,
	type GameId,
	type HiddenWordOptions,
	type SelectGameErrorCode,
} from '@partydita/protocol';

/** The id the room names Hidden Word by. */
export const HIDDEN_WORD: GameId = 'hidden_word';

/** About how long each pace plays, in minutes. */
export const PACE_MINUTES: Readonly<Record<Pace, number>> = HIDDEN_WORD_PRESET_MINUTES;

/** The words in a game the advanced options offer, as the production client's lobby does. */
export const WORD_CHOICES = [1, 3, 5, 8, 10] as const;

/**
 * Hidden Word's options as the room holds them: none while it holds another game, or none at all,
 * and none when they're off the API's shape.
 */
export function hiddenWordOptionsOf(lobby: LobbySnapshot): HiddenWordOptions | undefined {
	const { selected } = lobby;
	if (selected?.id !== HIDDEN_WORD) return undefined;
	try {
		return readHiddenWordOptions(selected.options);
	} catch {
		return undefined;
	}
}

/** Whether the room holds Hidden Word with every option `change` names as it names it. */
export function holdsHiddenWord(lobby: LobbySnapshot, change: Partial<HiddenWordOptions>): boolean {
	const held = hiddenWordOptionsOf(lobby);
	return (
		held !== undefined &&
		Object.entries(change).every(([key, value]) => held[key as keyof HiddenWordOptions] === value)
	);
}

/**
 * Picks Hidden Word with `change` over the options the room holds, or alone while it holds none.
 * Null when an option is out of the range the server takes.
 */
export function changeHiddenWord(
	lobby: LobbySnapshot,
	change: Partial<HiddenWordOptions>,
): Action<SelectGameErrorCode> | null {
	return selectHiddenWord({ ...hiddenWordOptionsOf(lobby), ...change });
}

/** Picks Hidden Word at `pace`: every option the pace sets, over what the room holds. */
export function setPace(lobby: LobbySnapshot, pace: Pace): Action<SelectGameErrorCode> | null {
	return changeHiddenWord(lobby, HIDDEN_WORD_PRESETS[pace]);
}

/** The pace every option of which the room holds, or null for "Custom". */
export function paceOf(options: HiddenWordOptions): Pace | null {
	return (
		(Object.keys(HIDDEN_WORD_PRESETS) as Pace[]).find((pace) =>
			Object.entries(HIDDEN_WORD_PRESETS[pace]).every(
				([key, value]) => options[key as keyof HiddenWordOptions] === value,
			),
		) ?? null
	);
}
