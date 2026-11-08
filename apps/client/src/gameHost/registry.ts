// The games this app has, the one place that lists them: each game's module, loaded only when a
// game it plays starts, as a chunk of its own, and the plaza's table it's played at.
import type { GameModule } from '@partydita/game-kit';
import type { TableId } from '@partydita/plaza';
import { readGameId, type GameId } from '@partydita/protocol';

export interface GameEntry {
	/**
	 * Fetches the game's module. Always a deferred `import()` of the game's package, so that no game
	 * weighs on the entry.
	 */
	readonly load: () => Promise<GameModule>;
	/** The plaza's table the game is played at. */
	readonly table: TableId;
}

export type GameRegistry = Readonly<Partial<Record<GameId, GameEntry>>>;

/** Each game comes with its own threshold, and joins the list then. */
export const GAMES: GameRegistry = {
	impostor: { load: async () => (await import('@partydita/impostor')).default, table: 'impostor' },
};

/** The entry of the game the room names by `id`, if this app has it. */
export function gameEntry(registry: GameRegistry, id: string): GameEntry | undefined {
	const known = readGameId(id);
	return known === null ? undefined : registry[known];
}
