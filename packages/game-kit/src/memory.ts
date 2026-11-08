// What a game keeps on the player's device, by its own keys, such as the tips they've seen or the
// pace its lobby last set: the platform's storage, kept apart from every other game's. Its own
// module, with nothing else of game-kit, so that the app gives a game its memory without loading
// any of game-kit's components into the entry.

export interface GameMemory {
	/** The value kept for `key`, or undefined when there's none or the device keeps nothing. */
	get(key: string): string | undefined;
	/** Keeps `value` for `key`, where the device can: a full or blocked storage keeps nothing. */
	set(key: string, value: string): void;
}

/** A memory that keeps nothing, for a game drawn where nothing is kept, as in a test. */
export const FORGETFUL: GameMemory = {
	get: () => undefined,
	set() {},
};
