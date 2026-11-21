// Where the games are launched from, at the plaza's table where every game is played: the host, or
// in a public room anyone seated in it (`mayStart`), picks one of them through the room, which holds
// the pick for everyone, and everyone there sees its lobby, where it's changed from a strip of the
// same games, the modes first. Where the room holds none, as a new room, the host's app picks the
// game the table recommends, as the host's press on it would. A game the room never picks, as the
// night's awards, starts at the host's press alone with the room's own action, and the room may keep
// it locked until the night has played enough: its registry line says both, and the choice reads
// them.
import {
	selectGame,
	type Action,
	type RoomSession,
	type SelectableGameId,
	type SelectedGame,
} from '@partydita/protocol';
import type { ListedGame } from './registry';

/**
 * The game the room picked, if it's one of `games`, can be played here and is picked at all: one the
 * room starts on its own has no lobby to show.
 */
export function pickAmong(
	games: readonly ListedGame[],
	selected: SelectedGame | null,
): ListedGame | undefined {
	return games.find(
		(game) => game.id === selected?.id && game.entry.available && game.entry.opens === undefined,
	);
}

/** `games` as the strip goes: the modes first, then the others. */
export function tileOrder(games: readonly ListedGame[]): readonly ListedGame[] {
	const mode = ({ entry }: ListedGame): boolean => entry.mode === true;
	return [...games.filter(mode), ...games.filter((game) => !mode(game))];
}

/**
 * The game the table recommends, the first of `games` its registry line marks so (`recommended`)
 * that can be played here and is picked at all.
 */
export function recommendedOf(games: readonly ListedGame[]): ListedGame | undefined {
	return games.find(
		({ entry }) => entry.recommended === true && entry.available && entry.opens === undefined,
	);
}

/** Who looks at the table, and whether the room is open, rather than opening again. */
export interface Picker {
	readonly hosting: boolean;
	readonly live: boolean;
}

/**
 * The game the host's app picks by itself, as the host's press on it would: the recommended one, where
 * the room is open and holds no game, picked or running, and the player hosts it. None otherwise,
 * so that a pick the host made, or one the room holds that this app can't show, stays.
 */
export function pickByItself(
	games: readonly ListedGame[],
	view: { readonly selectedGame: SelectedGame | null; readonly game: unknown },
	{ hosting, live }: Picker,
): ListedGame | undefined {
	if (!hosting || !live || view.selectedGame !== null || view.game !== null) return undefined;
	return recommendedOf(games);
}

/** What the place shows: the choice, or the pick's lobby. */
export type ChoiceShows =
	{ readonly kind: 'choice' } | { readonly kind: 'lobby'; readonly game: ListedGame };

/** What the place shows everyone there, the host included, from the room's pick of a game. */
export function choiceShows(
	games: readonly ListedGame[],
	selected: SelectedGame | null,
): ChoiceShows {
	const picked = pickAmong(games, selected);
	return picked === undefined ? { kind: 'choice' } : { kind: 'lobby', game: picked };
}

/** What of the choice may still be on its way, as its place knows it. */
export interface ChoiceOnItsWay {
	/** The host's app asked for the game it picks by itself already, for this stay. */
	readonly asked: boolean;
	/** An ask of the player's is on its way to the room, which only one who may pick sends. */
	readonly sending: boolean;
	/** The pick's lobby is on its way, its game's module loading. */
	readonly lobby: boolean;
}

/**
 * Whether the choice is still on its way, which the table's shape stands for meanwhile: where the
 * room holds a pick, its lobby; otherwise, the player's ask on its way, or for the host, the
 * recommended game the host's app picks by itself until it has asked, even while the room opens
 * again, since it asks once the room is open. Everyone else reads at once who picks, and a pick the
 * room refused, or took without holding it, leaves the strip to whoever may pick.
 */
export function choiceComing(
	games: readonly ListedGame[],
	view: { readonly selectedGame: SelectedGame | null; readonly game: unknown },
	hosting: boolean,
	{ asked, sending, lobby }: ChoiceOnItsWay,
): boolean {
	if (choiceShows(games, view.selectedGame).kind === 'lobby') return lobby;
	return sending || (!asked && pickByItself(games, view, { hosting, live: true }) !== undefined);
}

/**
 * What the host's press on `game`'s tile asks the room: the room's own action, which starts it at
 * once, for a game it never picks, or the pick of it its registry line says, at the quick pace, which
 * its own lobby then sets; with none, at the room's defaults.
 */
export function pickGame(game: ListedGame): Action<string> {
	const { opens, pick } = game.entry;
	// A game the host can't pick is one the room starts on its own, whose registry line says how.
	if (opens) return opens.action();
	return pick?.() ?? selectGame(game.id as SelectableGameId);
}

/** What a tile says in place of its card's line, in the table's words. */
export type TileSays =
	/** A game that can't be played here yet. */
	| { readonly kind: 'soon' }
	/** A game the room keeps locked until the night has played `left` more games. */
	| { readonly kind: 'night'; readonly left: number }
	/** The same, open: to the host, the games the night played. */
	| { readonly kind: 'played'; readonly count: number }
	/**
	 * The same, open: to everyone else, who opens it, by name, since its start stays the host's, as
	 * in a public room, where anyone seated picks the other games.
	 */
	| { readonly kind: 'opener'; readonly name: string };

export interface TileReader {
	/** The player hosts the room: theirs is the press on a game the room never picks. */
	readonly hosting: boolean;
	/** The host's name, or undefined while the room has none. */
	readonly host: string | undefined;
}

/**
 * What `game`'s tile says in place of its card's line, or null for its line. The night is the room's
 * view's (`session`): its numbers are counted here, never copied, and the room refuses a start it
 * finds early all the same.
 */
export function tileSays(
	game: ListedGame,
	session: RoomSession,
	{ hosting, host }: TileReader,
): TileSays | null {
	if (!game.entry.available) return { kind: 'soon' };
	if (game.entry.opens?.waitsForNight !== true) return null;
	const left = session.awardsFrom - session.played;
	if (left > 0) return { kind: 'night', left };
	return hosting || host === undefined
		? { kind: 'played', count: session.played }
		: { kind: 'opener', name: host };
}

/** Whether a tile that says `says` is locked: it can't be pressed, and says why. */
export function locks(says: TileSays | null): boolean {
	return says?.kind === 'soon' || says?.kind === 'night' || says?.kind === 'opener';
}
