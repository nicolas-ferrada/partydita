// 21's options as the room's lobby holds them, the pace they match, what the advanced options offer,
// and a change to them as an action. What the host changes goes to the room built from the options
// the room holds, since one left out would take its default. A pace sets all three options, so the
// options the room holds alone say which pace they match, or "Custom".
import { matchingPace, type LobbySnapshot, type Pace } from '@partydita/game-kit';
import {
	readTwentyOneOptions,
	selectTwentyOne,
	TWENTY_ONE_DECIDE_SECONDS,
	TWENTY_ONE_HAND_CHOICES,
	TWENTY_ONE_PRESET_MINUTES,
	TWENTY_ONE_PRESETS,
	type Action,
	type GameId,
	type SelectGameErrorCode,
	type TwentyOneOptions,
} from '@partydita/protocol';

/** The id the room names 21 by. */
export const TWENTY_ONE: GameId = 'twenty_one';

/** About how long each pace plays, in minutes. */
export const PACE_MINUTES: Readonly<Record<Pace, number>> = TWENTY_ONE_PRESET_MINUTES;

/** The hands in a game the advanced options offer: the presets' own, as the production client's. */
export const HAND_CHOICES = TWENTY_ONE_HAND_CHOICES;

/** The seconds to decide the advanced options offer: every one the API takes. */
export const DECIDE_CHOICES = TWENTY_ONE_DECIDE_SECONDS;

/**
 * 21's options as the room holds them: none while it holds another game, or none at all, and none
 * when they're off the API's shape.
 */
export function twentyOneOptionsOf(lobby: LobbySnapshot): TwentyOneOptions | undefined {
	const { selected } = lobby;
	if (selected?.id !== TWENTY_ONE) return undefined;
	try {
		return readTwentyOneOptions(selected.options);
	} catch {
		return undefined;
	}
}

/** Whether the room holds 21 with every option `change` names as it names it. */
export function holdsTwentyOne(lobby: LobbySnapshot, change: Partial<TwentyOneOptions>): boolean {
	const held = twentyOneOptionsOf(lobby);
	return (
		held !== undefined &&
		Object.entries(change).every(([key, value]) => held[key as keyof TwentyOneOptions] === value)
	);
}

/**
 * Picks 21 with `change` over the options the room holds, or alone while it holds none. Null when an
 * option is out of the range the server takes.
 */
export function changeTwentyOne(
	lobby: LobbySnapshot,
	change: Partial<TwentyOneOptions>,
): Action<SelectGameErrorCode> | null {
	return selectTwentyOne({ ...twentyOneOptionsOf(lobby), ...change });
}

/** Picks 21 at `pace`: all three options the pace sets. */
export function setPace(lobby: LobbySnapshot, pace: Pace): Action<SelectGameErrorCode> | null {
	return changeTwentyOne(lobby, TWENTY_ONE_PRESETS[pace]);
}

/** The pace all three options of which the room holds, or null for "Custom". */
export function paceOf(options: TwentyOneOptions): Pace | null {
	return matchingPace(TWENTY_ONE_PRESETS, options);
}
