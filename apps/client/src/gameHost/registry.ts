// The games this app has, the one place that lists them: each game's name and card, its line on the
// Zapping's wheel where a match can play a round of it, its module, loaded only where the game is
// launched from or as a game it plays starts, as a chunk of its own, whether it can be played here,
// whether it's a mode of the others, and how the room starts one it never picks. Every one is
// launched from and played at the plaza's one table, so that a game joins it with its one line.
import { card as awardsCard } from '@partydita/awards/card';
import { name as awardsName } from '@partydita/awards/name';
import { card as dilemmaCard } from '@partydita/dilemma/card';
import { name as dilemmaName } from '@partydita/dilemma/name';
import type { GameModule, GameName, WheelLine } from '@partydita/game-kit';
import type { GameCard } from '@partydita/game-kit/card';
import { card as hiddenWordCard } from '@partydita/hidden_word/card';
import { name as hiddenWordName } from '@partydita/hidden_word/name';
import { card as impostorCard } from '@partydita/impostor/card';
import { name as impostorName } from '@partydita/impostor/name';
import { GAME_IDS, openAwards, readGameId, type Action, type GameId } from '@partydita/protocol';
import { card as quizCard } from '@partydita/quiz/card';
import { name as quizName } from '@partydita/quiz/name';
import { card as rateCard } from '@partydita/rate/card';
import { name as rateName } from '@partydita/rate/name';
import { card as tuttiFruttiCard } from '@partydita/tutti_frutti/card';
import { name as tuttiFruttiName } from '@partydita/tutti_frutti/name';
import { card as twentyOneCard } from '@partydita/twenty_one/card';
import { name as twentyOneName } from '@partydita/twenty_one/name';

export interface GameEntry {
	/** Its name in every language, which the screens show without loading the game. */
	readonly name: GameName;
	/** Its card, which the table's choice draws as its tile without loading the game. */
	readonly card: GameCard;
	/**
	 * Its line on the Zapping's wheel in every language, from beside its name, for a game a match
	 * can play a round of: the games with one are those.
	 */
	readonly wheel?: WheelLine;
	/**
	 * Fetches the game's module. Always a deferred `import()` of the game's package, so that no game
	 * weighs on the entry.
	 */
	readonly load: () => Promise<GameModule>;
	/**
	 * Whether it can be picked and started here. A locked one says so where it's launched from, and
	 * its lobby never loads; one the room runs anyway still plays, since the server seats who plays.
	 */
	readonly available: boolean;
	/**
	 * Whether it's a mode that plays a bit of the other games, rather than a game of its own: the
	 * table's choice draws it as a wide banner over the rest. Not a mode when left out.
	 */
	readonly mode?: boolean;
	/**
	 * How the room starts it, where the host never picks it: the host's press on its tile sends
	 * the room's own action, and it starts at once, with no lobby. Left out, the host picks it
	 * through the room, and its lobby shows.
	 */
	readonly opens?: GameOpening;
}

/** How the room starts a game it never picks, as the night's awards. */
export interface GameOpening {
	/** The room's action that starts it. */
	readonly action: () => Action<string>;
	/**
	 * Whether the room keeps it locked until the night, the games played since the room opened or
	 * the last time it ran, reaches the room's mark, as the room's view tells them (`session`).
	 */
	readonly waitsForNight: boolean;
}

export type GameRegistry = Readonly<Partial<Record<GameId, GameEntry>>>;

/** Each game comes with its own threshold, and joins the list then. */
export const GAMES: GameRegistry = {
	impostor: {
		name: impostorName,
		card: impostorCard,
		load: async () => (await import('@partydita/impostor')).default,
		available: true,
	},
	tutti_frutti: {
		name: tuttiFruttiName,
		card: tuttiFruttiCard,
		load: async () => (await import('@partydita/tutti_frutti')).default,
		available: true,
	},
	rate: {
		name: rateName,
		card: rateCard,
		load: async () => (await import('@partydita/rate')).default,
		available: true,
	},
	dilemma: {
		name: dilemmaName,
		card: dilemmaCard,
		load: async () => (await import('@partydita/dilemma')).default,
		available: true,
	},
	hidden_word: {
		name: hiddenWordName,
		card: hiddenWordCard,
		load: async () => (await import('@partydita/hidden_word')).default,
		available: true,
	},
	quiz: {
		name: quizName,
		card: quizCard,
		load: async () => (await import('@partydita/quiz')).default,
		available: true,
	},
	twenty_one: {
		name: twentyOneName,
		card: twentyOneCard,
		load: async () => (await import('@partydita/twenty_one')).default,
		available: true,
	},
	awards: {
		name: awardsName,
		card: awardsCard,
		load: async () => (await import('@partydita/awards')).default,
		available: true,
		opens: { action: openAwards, waitsForNight: true },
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

/** The games this app has, locked ones included, in the order the lobby lists them. */
export function listedGames(registry: GameRegistry): readonly ListedGame[] {
	return GAME_IDS.flatMap((id) => {
		const entry = registry[id];
		return entry ? [{ id, entry }] : [];
	});
}

/** The name of the game the room names by `id`, or null for one this app doesn't have. */
export function gameNameOf(registry: GameRegistry, id: string): GameName | null {
	return gameEntry(registry, id)?.name ?? null;
}
