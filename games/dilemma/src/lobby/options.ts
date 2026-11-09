// Dilemma's options as the room's lobby holds them, the pace they match, what the advanced options
// offer, and a change to them as an action. What the host changes goes to the room built from the
// options the room holds, since one left out would take its default. A pace sets both options, so
// the options the room holds alone say which pace they match, or "Custom".
import { matchingPace, type LobbySnapshot, type Pace } from '@partydita/game-kit';
import {
	DILEMMA_COUNT_CHOICES,
	DILEMMA_PRESET_MINUTES,
	DILEMMA_PRESETS,
	readDilemmaOptions,
	selectDilemma,
	type Action,
	type DilemmaOptions,
	type GameId,
	type SelectGameErrorCode,
} from '@partydita/protocol';

/** The id the room names Dilemma by. */
export const DILEMMA: GameId = 'dilemma';

/** About how long each pace plays, in minutes. */
export const PACE_MINUTES: Readonly<Record<Pace, number>> = DILEMMA_PRESET_MINUTES;

/** The dilemmas in a game the advanced options offer, as the API says the production client does. */
export const DILEMMA_CHOICES = DILEMMA_COUNT_CHOICES;

/** The seconds to pick the advanced options offer, as the production client's lobby does. */
export const PICK_CHOICES = [10, 15, 20, 30] as const;

/**
 * Dilemma's options as the room holds them: none while it holds another game, or none at all, and
 * none when they're off the API's shape.
 */
export function dilemmaOptionsOf(lobby: LobbySnapshot): DilemmaOptions | undefined {
	const { selected } = lobby;
	if (selected?.id !== DILEMMA) return undefined;
	try {
		return readDilemmaOptions(selected.options);
	} catch {
		return undefined;
	}
}

/** Whether the room holds Dilemma with every option `change` names as it names it. */
export function holdsDilemma(lobby: LobbySnapshot, change: Partial<DilemmaOptions>): boolean {
	const held = dilemmaOptionsOf(lobby);
	return (
		held !== undefined &&
		Object.entries(change).every(([key, value]) => held[key as keyof DilemmaOptions] === value)
	);
}

/**
 * Picks Dilemma with `change` over the options the room holds, or alone while it holds none. Null
 * when an option is out of the range the server takes.
 */
export function changeDilemma(
	lobby: LobbySnapshot,
	change: Partial<DilemmaOptions>,
): Action<SelectGameErrorCode> | null {
	return selectDilemma({ ...dilemmaOptionsOf(lobby), ...change });
}

/** Picks Dilemma at `pace`: both options the pace sets. */
export function setPace(lobby: LobbySnapshot, pace: Pace): Action<SelectGameErrorCode> | null {
	return changeDilemma(lobby, DILEMMA_PRESETS[pace]);
}

/** The pace both options of which the room holds, or null for "Custom". */
export function paceOf(options: DilemmaOptions): Pace | null {
	return matchingPace(DILEMMA_PRESETS, options);
}
