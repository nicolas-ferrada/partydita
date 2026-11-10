// What each game keeps on the player's device, such as the tips they've seen, and what game-kit's own
// pieces keep there, the same for every game, such as where the secret card sits: the platform's
// storage, each game's keys under the game's own name and game-kit's under its own, so that no game
// reads another's. Whatever the device can't keep lasts as long as the page, so that a tip still
// shows only once a visit.
import type { Platform } from '@partydita/core';
import type { GameMemory } from '@partydita/game-kit';

/** Each game's memory, by the game's id. */
export type GameMemories = (gameId: string) => GameMemory;

/** A memory of keys under `prefix` in `storage`, and in `page` for as long as the page lives. */
function keptUnder(
	storage: Platform['storage'],
	prefix: string,
	page: Map<string, string>,
): GameMemory {
	const keyOf = (key: string): string => `${prefix}${key}`;
	return {
		get: (key) => (storage.available ? storage.get(keyOf(key)) : undefined) ?? page.get(keyOf(key)),
		set(key, value) {
			page.set(keyOf(key), value);
			if (storage.available) storage.set(keyOf(key), value);
		},
	};
}

export function gameMemories(storage: Platform['storage']): GameMemories {
	const page = new Map<string, string>();
	return (gameId) => keptUnder(storage, `game.${gameId}.`, page);
}

/** game-kit's memory, the same for every game. */
export function kitMemory(storage: Platform['storage']): GameMemory {
	return keptUnder(storage, 'kit.', new Map());
}
