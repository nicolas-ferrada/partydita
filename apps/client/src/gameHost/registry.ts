// The games this app has, the one place that lists them: each game's name and card, its line on the
// Zapping's wheel where a match can play a round of it, its module, loaded only where the game is
// launched from or as a game it plays starts, as a chunk of its own, the host's pick of it at the
// quick pace, whether it can be played here, whether it's a mode of the others, the mark of the game
// that plays rounds of the others, how the room starts one it never picks, the mark of one whose end
// names no winners, the mark of one with secrets for the secret card in streamer mode, the mark of
// the one that closes the night, the mark of the one the table recommends to start with, the
// dressing the plaza's table wears for it, and how a profile says the best game of it. Every one is
// launched from and played at the plaza's one table, so that a game joins it with its one line.
import { card as awardsCard } from '@partydita/awards/card';
import { name as awardsName } from '@partydita/awards/name';
import { card as cambioCard } from '@partydita/cambio/card';
import { name as cambioName } from '@partydita/cambio/name';
import { wheelLine as cambioWheel } from '@partydita/cambio/wheelLine';
import { card as dilemmaCard } from '@partydita/dilemma/card';
import { name as dilemmaName } from '@partydita/dilemma/name';
import { wheelLine as dilemmaWheel } from '@partydita/dilemma/wheelLine';
import { card as doodleChainCard } from '@partydita/doodle_chain/card';
import { name as doodleChainName } from '@partydita/doodle_chain/name';
import { wheelLine as doodleChainWheel } from '@partydita/doodle_chain/wheelLine';
import type {
	GameContext,
	GameModule,
	GameName,
	MountedGame,
	RoundsModule,
	WheelLine,
} from '@partydita/game-kit';
import type { GameCard } from '@partydita/game-kit/card';
import type { DressingId } from '@partydita/plaza';
import type { WithLaterTexts } from '@partydita/ui';
import { card as hiddenWordCard } from '@partydita/hidden_word/card';
import { name as hiddenWordName } from '@partydita/hidden_word/name';
import { wheelLine as hiddenWordWheel } from '@partydita/hidden_word/wheelLine';
import { card as impostorCard } from '@partydita/impostor/card';
import { name as impostorName } from '@partydita/impostor/name';
import { wheelLine as impostorWheel } from '@partydita/impostor/wheelLine';
import {
	DILEMMA_PRESETS,
	GAME_IDS,
	HIDDEN_WORD_PRESETS,
	IMPOSTOR_PRESETS,
	openAwards,
	QUIZ_PRESETS,
	RATE_PRESETS,
	readGameId,
	selectDilemma,
	selectHiddenWord,
	selectImpostor,
	selectQuiz,
	selectRate,
	selectShuffle,
	selectTuttiFrutti,
	selectTwentyOne,
	SHUFFLE_PRESETS,
	TUTTI_FRUTTI_PRESETS,
	TWENTY_ONE_PRESETS,
	type Action,
	type GameId,
	type RoomView,
} from '@partydita/protocol';
import { card as quizCard } from '@partydita/quiz/card';
import { name as quizName } from '@partydita/quiz/name';
import { wheelLine as quizWheel } from '@partydita/quiz/wheelLine';
import { card as rateCard } from '@partydita/rate/card';
import { name as rateName } from '@partydita/rate/name';
import { wheelLine as rateWheel } from '@partydita/rate/wheelLine';
import { card as shuffleCard } from '@partydita/shuffle/card';
import { name as shuffleName } from '@partydita/shuffle/name';
import { card as tuttiFruttiCard } from '@partydita/tutti_frutti/card';
import { name as tuttiFruttiName } from '@partydita/tutti_frutti/name';
import { wheelLine as tuttiFruttiWheel } from '@partydita/tutti_frutti/wheelLine';
import { card as twentyOneCard } from '@partydita/twenty_one/card';
import { name as twentyOneName } from '@partydita/twenty_one/name';
import { wheelLine as twentyOneWheel } from '@partydita/twenty_one/wheelLine';

/**
 * A game's module that the host mounts with a game's context alone. Its `mount` is typed as a
 * function rather than a method, which TypeScript checks strictly, so that a module whose `mount`
 * needs more, as one that plays rounds of the others, can't pass for one.
 */
export type PlainModule = Omit<GameModule, 'mount'> & {
	readonly mount: (target: HTMLElement, context: GameContext) => MountedGame;
};

/** What the registry says of any game it lists. */
interface Listing {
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
	/**
	 * The room's pick of it that the host's press sends, at the pace the table picks every game at
	 * (`atQuickPace`). Left out, or null, the press picks it at the room's defaults.
	 */
	readonly pick?: () => Action<string> | null;
	/**
	 * Marks a game whose end names no winners, as the night's awards, which hand out awards
	 * instead: back in the lobby, the room's panel says only that it was the last game. Left out,
	 * the panel names the winners the room's view gives.
	 */
	readonly namesWinners?: false;
	/**
	 * Marks a game with secrets that go into the secret card in streamer mode, as the Impostor's
	 * word: the camera's sheet gives it a switch, which the player turns off to show them where the
	 * game always draws them. Left out, the game has none to choose.
	 */
	readonly secretCard?: true;
	/**
	 * Marks the game that closes the night, as the night's awards: back in the lobby after it, the
	 * room's panel invites the players to the community's own game night. Left out, it doesn't.
	 */
	readonly closesNight?: true;
	/**
	 * Marks the game the table recommends to start with, as the Zapping: its tiles say so. Left out,
	 * it isn't.
	 */
	readonly recommended?: true;
	/**
	 * The look the plaza's table wears while it's picked or played, one of the plaza's dressings.
	 * Left out, the table stays as it is at the choice.
	 */
	readonly dressing?: DressingId;
	/**
	 * How a profile says the player's best game of it, for a game whose score isn't points: as how
	 * far they got (`reached`), the score's thousands, as ¡Cambio!'s scores count it. Left out, as
	 * its points.
	 */
	readonly best?: 'reached';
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

/** A game the host mounts with a game's context, played on its own or as a round of a match. */
export interface PlainEntry extends Listing {
	readonly playsRounds?: false;
	/**
	 * Fetches the game's module. Always a deferred `import()` of the game's package, so that no game
	 * weighs on the entry.
	 */
	readonly load: () => Promise<PlainModule>;
}

/**
 * The game that plays rounds of the others, as the Zapping, marked as such: the host mounts it with
 * the way to play a round of another inside its own screen (`RoundsContext`), which no other game
 * gets. It's never played as a round itself.
 */
export interface RoundsEntry extends Listing {
	readonly playsRounds: true;
	/** Fetches the game's module, a deferred `import()` as any game's. */
	readonly load: () => Promise<RoundsModule>;
}

export type GameEntry = PlainEntry | RoundsEntry;

export type GameRegistry = Readonly<Partial<Record<GameId, GameEntry>>>;

/**
 * The room's pick of a game at its quick pace, from its presets in the API's contract: the table
 * picks every game at it, so that a table that just sat down plays a short game first, and the host
 * lengthens it in its lobby.
 */
export function atQuickPace<Options>(
	select: (options: Partial<Options>) => Action<string> | null,
	presets: { readonly quick: Partial<Options> },
): () => Action<string> | null {
	return () => select(presets.quick);
}

/** Each game comes with its own threshold, and joins the list then. */
export const GAMES: GameRegistry = {
	shuffle: {
		name: shuffleName,
		card: shuffleCard,
		load: async () => (await import('@partydita/shuffle')).default,
		pick: atQuickPace(selectShuffle, SHUFFLE_PRESETS),
		available: true,
		mode: true,
		playsRounds: true,
		recommended: true,
		// No dressing: the plain table wears its look, so that a room that holds it, as most do, shows
		// the table as it drew before the room said so.
	},
	impostor: {
		name: impostorName,
		card: impostorCard,
		wheel: impostorWheel,
		load: async () => (await import('@partydita/impostor')).default,
		pick: atQuickPace(selectImpostor, IMPOSTOR_PRESETS),
		available: true,
		secretCard: true,
		dressing: 'dusk',
	},
	tutti_frutti: {
		name: tuttiFruttiName,
		card: tuttiFruttiCard,
		wheel: tuttiFruttiWheel,
		load: async () => (await import('@partydita/tutti_frutti')).default,
		pick: atQuickPace(selectTuttiFrutti, TUTTI_FRUTTI_PRESETS),
		available: true,
		dressing: 'papers',
	},
	rate: {
		name: rateName,
		card: rateCard,
		wheel: rateWheel,
		load: async () => (await import('@partydita/rate')).default,
		pick: atQuickPace(selectRate, RATE_PRESETS),
		available: true,
		secretCard: true,
		dressing: 'numbers',
	},
	dilemma: {
		name: dilemmaName,
		card: dilemmaCard,
		wheel: dilemmaWheel,
		load: async () => (await import('@partydita/dilemma')).default,
		pick: atQuickPace(selectDilemma, DILEMMA_PRESETS),
		available: true,
		dressing: 'paddles',
	},
	hidden_word: {
		name: hiddenWordName,
		card: hiddenWordCard,
		wheel: hiddenWordWheel,
		load: async () => (await import('@partydita/hidden_word')).default,
		pick: atQuickPace(selectHiddenWord, HIDDEN_WORD_PRESETS),
		available: true,
		dressing: 'tiles',
	},
	quiz: {
		name: quizName,
		card: quizCard,
		wheel: quizWheel,
		load: async () => (await import('@partydita/quiz')).default,
		pick: atQuickPace(selectQuiz, QUIZ_PRESETS),
		available: true,
		dressing: 'quizShow',
	},
	twenty_one: {
		name: twentyOneName,
		card: twentyOneCard,
		wheel: twentyOneWheel,
		load: async () => (await import('@partydita/twenty_one')).default,
		pick: atQuickPace(selectTwentyOne, TWENTY_ONE_PRESETS),
		available: true,
		secretCard: true,
		dressing: 'felt',
	},
	// Garabato en cadena: on the wheel, which plays it in a private room alone, and no pick of its own,
	// so the host's press picks it at the room's defaults.
	doodle_chain: {
		name: doodleChainName,
		card: doodleChainCard,
		wheel: doodleChainWheel,
		load: async () => (await import('@partydita/doodle_chain')).default,
		available: true,
		secretCard: true,
		dressing: 'sketch',
	},
	// No pick of its own: it has no options, so the host's press picks it at the room's defaults.
	cambio: {
		name: cambioName,
		card: cambioCard,
		wheel: cambioWheel,
		load: async () => (await import('@partydita/cambio')).default,
		available: true,
		dressing: 'tv',
		best: 'reached',
	},
	awards: {
		name: awardsName,
		card: awardsCard,
		load: async () => (await import('@partydita/awards')).default,
		available: true,
		opens: { action: openAwards, waitsForNight: true },
		namesWinners: false,
		closesNight: true,
		dressing: 'stage',
	},
};

/**
 * The games this app has that a build lists only where it offers them, by their ids in its setting
 * (`VITE_EXTRA_GAMES`, split by commas), as one only the dev environment's server plays yet:
 * production lists none of them. None today: Garabato en cadena, the last, plays everywhere now.
 */
export const EXTRA_GAMES: GameRegistry = {};

/** Every game this app has, the extra ones included. */
export const ALL_GAMES: GameRegistry = { ...GAMES, ...EXTRA_GAMES };

/**
 * The games a build lists: every game but the extra ones, and those of them `offer` names by id,
 * split by commas. An id it doesn't know names nothing.
 */
export function offeredGames(offer: string | undefined, extra = EXTRA_GAMES): GameRegistry {
	const named = new Set((offer ?? '').split(',').map((id) => id.trim()));
	return {
		...GAMES,
		...Object.fromEntries(Object.entries(extra).filter(([id]) => named.has(id))),
	};
}

/**
 * The games `registry` lists, each fetched with the texts that come after the first screen too,
 * which game-kit's pieces show (`withLaterTexts`), so that a game never shows one before it's there.
 */
export function loadingWithTexts(
	registry: GameRegistry,
	withLaterTexts: WithLaterTexts,
): GameRegistry {
	return Object.fromEntries(
		Object.entries(registry).map(([id, entry]): [string, GameEntry] => [
			id,
			entry.playsRounds
				? { ...entry, load: withLaterTexts(entry.load) }
				: { ...entry, load: withLaterTexts(entry.load) },
		]),
	);
}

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
 * Whether the room's view names a game this app doesn't have, as the game running or the game
 * picked: a sign that this version is older than the server.
 */
export function namesMissingGame(
	view: Pick<RoomView, 'game' | 'selectedGame'>,
	registry: GameRegistry,
): boolean {
	return [view.game, view.selectedGame].some(
		(game) => game !== null && gameEntry(registry, game.id) === undefined,
	);
}

/** The games this app has, locked ones included, in the order the lobby lists them. */
export function listedGames(registry: GameRegistry): readonly ListedGame[] {
	return GAME_IDS.flatMap((id) => {
		const entry = registry[id];
		return entry ? [{ id, entry }] : [];
	});
}

/**
 * The games with secrets for the secret card, locked ones included, in the order the lobby lists
 * them.
 */
export function secretCardGames(registry: GameRegistry): readonly ListedGame[] {
	return listedGames(registry).filter(({ entry }) => entry.secretCard === true);
}

/** The name of the game the room names by `id`, or null for one this app doesn't have. */
export function gameNameOf(registry: GameRegistry, id: string): GameName | null {
	return gameEntry(registry, id)?.name ?? null;
}

/** A game's module as it loaded, with whether it plays rounds of the others, as its entry says. */
export type LoadedGame =
	| { readonly playsRounds: false; readonly module: PlainModule }
	| { readonly playsRounds: true; readonly module: RoundsModule };

/** Fetches the module of the game `entry` lists, told apart by its mark. */
export function loadGame(entry: GameEntry): Promise<LoadedGame> {
	return entry.playsRounds
		? entry.load().then((module) => ({ playsRounds: true, module }))
		: entry.load().then((module) => ({ playsRounds: false, module }));
}

/**
 * The entry of the game the room names by `id`, for a round of a match: any game this app has but
 * the one that plays rounds of the others.
 */
export function roundEntry(registry: GameRegistry, id: string): PlainEntry | undefined {
	const entry = gameEntry(registry, id);
	return entry?.playsRounds ? undefined : entry;
}
