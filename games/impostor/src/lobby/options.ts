// The Impostor's options as the room's lobby holds them, and a change to them as an action. What the
// host changes goes to the room built from the options the room holds, since one left out would take
// its default.
import type { LobbySnapshot } from '@partydita/game-kit';
import {
	readImpostorOptions,
	selectImpostor,
	type Action,
	type GameId,
	type ImpostorOptions,
	type SelectGameErrorCode,
} from '@partydita/protocol';

/** The id the room names the Impostor by. */
export const IMPOSTOR: GameId = 'impostor';

/**
 * The Impostor's options as the room holds them: none while it holds another game, or none at all,
 * and none when they're off the API's shape.
 */
export function impostorOptionsOf(lobby: LobbySnapshot): ImpostorOptions | undefined {
	const { selected } = lobby;
	if (selected?.id !== IMPOSTOR) return undefined;
	try {
		return readImpostorOptions(selected.options);
	} catch {
		return undefined;
	}
}

/** Whether the room holds the Impostor with every option `change` names as it names it. */
export function holdsImpostor(lobby: LobbySnapshot, change: Partial<ImpostorOptions>): boolean {
	const held = impostorOptionsOf(lobby);
	return (
		held !== undefined &&
		Object.entries(change).every(([key, value]) => held[key as keyof ImpostorOptions] === value)
	);
}

/**
 * Picks the Impostor with `change` over the options the room holds, or over the defaults while it
 * holds none. Null when an option is out of the range the server takes.
 */
export function changeImpostor(
	lobby: LobbySnapshot,
	change: Partial<ImpostorOptions>,
): Action<SelectGameErrorCode> | null {
	return selectImpostor({ ...impostorOptionsOf(lobby), ...change });
}
