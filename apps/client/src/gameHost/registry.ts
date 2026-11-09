// The games this app has, the one place that lists them: each game's name, its module, loaded only
// where the game is launched from or as a game it plays starts, as a chunk of its own, the plaza's
// table it's launched from and played at, and whether it can be played here. The games a table
// hosts, its family, are the games listed at it, so that a game joins a table with its one line.
import type { GameModule, GameName } from '@partydita/game-kit';
import { name as hiddenWordName } from '@partydita/hidden_word/name';
import { name as impostorName } from '@partydita/impostor/name';
import type { TableId } from '@partydita/plaza';
import { GAME_IDS, readGameId, type GameId } from '@partydita/protocol';
import { name as tuttiFruttiName } from '@partydita/tutti_frutti/name';

export interface GameEntry {
	/** Its name in every language, which the screens show without loading the game. */
	readonly name: GameName;
	/**
	 * Fetches the game's module. Always a deferred `import()` of the game's package, so that no game
	 * weighs on the entry.
	 */
	readonly load: () => Promise<GameModule>;
	/**
	 * The plaza's table the game is launched from and played at, one of the family of games that
	 * table hosts.
	 */
	readonly table: TableId;
	/**
	 * Whether it can be picked and started here. A locked one says so where it's launched from, and
	 * its lobby never loads; one the room runs anyway still plays, since the server seats who plays.
	 */
	readonly available: boolean;
}

export type GameRegistry = Readonly<Partial<Record<GameId, GameEntry>>>;

/** Each game comes with its own threshold, and joins the list, and its table, then. */
export const GAMES: GameRegistry = {
	impostor: {
		name: impostorName,
		load: async () => (await import('@partydita/impostor')).default,
		table: 'impostor',
		available: true,
	},
	tutti_frutti: {
		name: tuttiFruttiName,
		load: async () => (await import('@partydita/tutti_frutti')).default,
		table: 'tutti',
		available: true,
	},
	hidden_word: {
		name: hiddenWordName,
		load: async () => (await import('@partydita/hidden_word')).default,
		table: 'tutti',
		available: true,
	},
};

/** A game this app has, by the id the room names it by. */
export interface ListedGame {
	readonly id: GameId;
	readonly entry: GameEntry;
}

/** The entry of the game the room names by `id`, if this app has it. */
export function gameEntry(registry: GameRegistry, id: string): GameEntry | undefined {
	const known = readGameId(id);
	return known === null ? undefined : registry[known];
}

/**
 * The games launched from the plaza's `table`, its family, that this app has, locked ones included,
 * in the order the lobby lists them. None where the table's games are still to come.
 */
export function gamesAt(registry: GameRegistry, table: TableId): readonly ListedGame[] {
	return GAME_IDS.flatMap((id) => {
		const entry = registry[id];
		return entry?.table === table ? [{ id, entry }] : [];
	});
}

/** The name of the game the room names by `id`, or null for one this app doesn't have. */
export function gameNameOf(registry: GameRegistry, id: string): GameName | null {
	return gameEntry(registry, id)?.name ?? null;
}
