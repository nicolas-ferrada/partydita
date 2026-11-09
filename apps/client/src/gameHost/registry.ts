// The games this app has, the one place that lists them: each game's name and card, its line on the
// Zapping's wheel where a match can play a round of it, its module, loaded only where the game is
// launched from or as a game it plays starts, as a chunk of its own, whether it can be played here,
// and whether it's a mode of the others. Every one is launched from and played at the plaza's one
// table, so that a game joins it with its one line.
import { card as dilemmaCard } from '@partydita/dilemma/card';
import { name as dilemmaName } from '@partydita/dilemma/name';
import { wheelLine as dilemmaWheel } from '@partydita/dilemma/wheelLine';
import type { GameModule, GameName, WheelLine } from '@partydita/game-kit';
import type { GameCard } from '@partydita/game-kit/card';
import { card as hiddenWordCard } from '@partydita/hidden_word/card';
import { name as hiddenWordName } from '@partydita/hidden_word/name';
import { wheelLine as hiddenWordWheel } from '@partydita/hidden_word/wheelLine';
import { card as impostorCard } from '@partydita/impostor/card';
import { name as impostorName } from '@partydita/impostor/name';
import { wheelLine as impostorWheel } from '@partydita/impostor/wheelLine';
import { GAME_IDS, readGameId, type GameId } from '@partydita/protocol';
import { card as quizCard } from '@partydita/quiz/card';
import { name as quizName } from '@partydita/quiz/name';
import { wheelLine as quizWheel } from '@partydita/quiz/wheelLine';
import { card as rateCard } from '@partydita/rate/card';
import { name as rateName } from '@partydita/rate/name';
import { wheelLine as rateWheel } from '@partydita/rate/wheelLine';
import { card as tuttiFruttiCard } from '@partydita/tutti_frutti/card';
import { name as tuttiFruttiName } from '@partydita/tutti_frutti/name';
import { wheelLine as tuttiFruttiWheel } from '@partydita/tutti_frutti/wheelLine';
import { card as twentyOneCard } from '@partydita/twenty_one/card';
import { name as twentyOneName } from '@partydita/twenty_one/name';
import { wheelLine as twentyOneWheel } from '@partydita/twenty_one/wheelLine';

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
}

export type GameRegistry = Readonly<Partial<Record<GameId, GameEntry>>>;

/** Each game comes with its own threshold, and joins the list then. */
export const GAMES: GameRegistry = {
	impostor: {
		name: impostorName,
		card: impostorCard,
		wheel: impostorWheel,
		load: async () => (await import('@partydita/impostor')).default,
		available: true,
	},
	tutti_frutti: {
		name: tuttiFruttiName,
		card: tuttiFruttiCard,
		wheel: tuttiFruttiWheel,
		load: async () => (await import('@partydita/tutti_frutti')).default,
		available: true,
	},
	rate: {
		name: rateName,
		card: rateCard,
		wheel: rateWheel,
		load: async () => (await import('@partydita/rate')).default,
		available: true,
	},
	dilemma: {
		name: dilemmaName,
		card: dilemmaCard,
		wheel: dilemmaWheel,
		load: async () => (await import('@partydita/dilemma')).default,
		available: true,
	},
	hidden_word: {
		name: hiddenWordName,
		card: hiddenWordCard,
		wheel: hiddenWordWheel,
		load: async () => (await import('@partydita/hidden_word')).default,
		available: true,
	},
	quiz: {
		name: quizName,
		card: quizCard,
		wheel: quizWheel,
		load: async () => (await import('@partydita/quiz')).default,
		available: true,
	},
	twenty_one: {
		name: twentyOneName,
		card: twentyOneCard,
		wheel: twentyOneWheel,
		load: async () => (await import('@partydita/twenty_one')).default,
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
