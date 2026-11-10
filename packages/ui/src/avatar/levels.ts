// Where an avatar finds its player's level, which their rank's ring is drawn from. The app provides
// the players' levels once, as it starts, from the room and the session. An avatar finds them here
// rather than in its props because a game draws the same avatar in a Svelte tree of its own, which
// the app's context doesn't reach and which knows nothing of levels.

/** The players' levels, by their id. */
export interface Levels {
	/**
	 * A store's subscribe: calls `run` with the levels now and whenever they change. A player missing
	 * from them has no level known.
	 */
	subscribe(run: (levels: ReadonlyMap<string, number>) => void): () => void;
}

let provided: Levels | undefined;

/**
 * Every avatar with a player's id wears the ring of their rank by `levels` from now on, and with
 * none, no ring. The app provides them once, as it starts.
 */
export function provideLevels(levels: Levels | undefined): void {
	provided = levels;
}

/** The levels provided, if any. */
export const providedLevels = (): Levels | undefined => provided;
