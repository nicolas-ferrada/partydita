// Rate's options as the room's lobby holds them, the pace they match, and a change to them as an
// action. What the host changes goes to the room built from the options the room holds, since one
// left out would take its default. A pace sets the rounds and both times over what the room holds,
// keeping the reveal's and the result's times, so the options the room holds alone say which pace
// they match, or "Custom".
import { matchingPace, type LobbySnapshot, type Pace } from '@partydita/game-kit';
import {
	RATE_PRESET_MINUTES,
	RATE_PRESETS,
	readRateOptions,
	selectRate,
	type Action,
	type GameId,
	type RateOptions,
	type SelectGameErrorCode,
} from '@partydita/protocol';

/** The id the room names Rate by. */
export const RATE: GameId = 'rate';

/** About how long each pace plays, in minutes. */
export const PACE_MINUTES: Readonly<Record<Pace, number>> = RATE_PRESET_MINUTES;

/** The rounds the advanced options offer, as the production client's lobby does. */
export const ROUND_CHOICES = [1, 2, 3, 5, 8] as const;

/**
 * Rate's options as the room holds them: none while it holds another game, or none at all, and none
 * when they're off the API's shape.
 */
export function rateOptionsOf(lobby: LobbySnapshot): RateOptions | undefined {
	const { selected } = lobby;
	if (selected?.id !== RATE) return undefined;
	try {
		return readRateOptions(selected.options);
	} catch {
		return undefined;
	}
}

/** Whether the room holds Rate with every option `change` names as it names it. */
export function holdsRate(lobby: LobbySnapshot, change: Partial<RateOptions>): boolean {
	const held = rateOptionsOf(lobby);
	return (
		held !== undefined &&
		Object.entries(change).every(([key, value]) => held[key as keyof RateOptions] === value)
	);
}

/**
 * Picks Rate with `change` over the options the room holds, or alone while it holds none. Null when
 * an option is out of the range the server takes.
 */
export function changeRate(
	lobby: LobbySnapshot,
	change: Partial<RateOptions>,
): Action<SelectGameErrorCode> | null {
	return selectRate({ ...rateOptionsOf(lobby), ...change });
}

/** Picks Rate at `pace`: its rounds and both times, over what the room holds. */
export function setPace(lobby: LobbySnapshot, pace: Pace): Action<SelectGameErrorCode> | null {
	return changeRate(lobby, RATE_PRESETS[pace]);
}

/** The pace whose rounds and times the room holds, or null for "Custom". */
export function paceOf(options: RateOptions): Pace | null {
	return matchingPace(RATE_PRESETS, options);
}
