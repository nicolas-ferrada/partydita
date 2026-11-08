// What each game keeps on the player's device, such as the tips they've seen: the platform's
// storage, each key under the game's own name, so that no game reads another's. Whatever the device
// can't keep lasts as long as the page, so that a tip still shows only once a visit.
import type { Platform } from '@partydita/core';
import type { GameMemory } from '@partydita/game-kit';

/** Each game's memory, by the game's id. */
export type GameMemories = (gameId: string) => GameMemory;

export function gameMemories(storage: Platform['storage']): GameMemories {
	const page = new Map<string, string>();
	return (gameId) => {
		const keyOf = (key: string): string => `game.${gameId}.${key}`;
		return {
			get: (key) =>
				(storage.available ? storage.get(keyOf(key)) : undefined) ?? page.get(keyOf(key)),
			set(key, value) {
				page.set(keyOf(key), value);
				if (storage.available) storage.set(keyOf(key), value);
			},
		};
	};
}
