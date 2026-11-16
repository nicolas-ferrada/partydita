// Where the games are launched from, at the plaza's table where every game is played: the host picks
// one of them through the room, which holds the pick for everyone, and everyone there sees its
// lobby. The host may go back from that lobby to the choice to change the pick: until the room holds
// another, the host sees the choice, and everyone else the lobby of the pick the room still holds.
// The choice is a grid of the games' tiles, the modes first. A game the room never picks, as the
// night's awards, starts at the host's press with the room's own action, and the room may keep it
// locked until the night has played enough: its registry line says both, and the choice reads them.
import {
	selectGame,
	type Action,
	type RoomSession,
	type SelectableGameId,
	type SelectedGame,
} from '@partydita/protocol';
import type { ListedGame } from './registry';
import { createStore } from './store';
import type { Readable } from '@partydita/game-kit';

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

/** `games` as the choice's tiles go: the modes first, as banners over the rest, then the others. */
export function tileOrder(games: readonly ListedGame[]): readonly ListedGame[] {
	const mode = ({ entry }: ListedGame): boolean => entry.mode === true;
	return [...games.filter(mode), ...games.filter((game) => !mode(game))];
}

/** What the place shows: the choice, with the room's pick among its games, or the pick's lobby. */
export type ChoiceShows =
	| { readonly kind: 'choice'; readonly picked: ListedGame | undefined }
	| { readonly kind: 'lobby'; readonly game: ListedGame };

export interface Chooser {
	/** The player hosts the room: theirs is the pick. */
	readonly hosting: boolean;
	/** The pick the host went back to the choice from, to change it, by its id, or null. */
	readonly changing: string | null;
}

/** What the place shows the player, from the room's pick of a game. */
export function choiceShows(
	games: readonly ListedGame[],
	selected: SelectedGame | null,
	{ hosting, changing }: Chooser,
): ChoiceShows {
	const picked = pickAmong(games, selected);
	return picked === undefined || (hosting && changing === picked.id)
		? { kind: 'choice', picked }
		: { kind: 'lobby', game: picked };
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
	/** The same, open: to everyone else, who opens it, by name. */
	| { readonly kind: 'opener'; readonly name: string };

export interface TileReader {
	/** The player hosts the room: theirs is the press. */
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
	return says?.kind === 'soon' || says?.kind === 'night';
}

/** The host going back to the choice to change the pick, which takes Back while it is open. */
export interface Changing extends Readable<string | null> {
	/** Goes back to the choice from `game`'s lobby. Nothing happens while it is already open. */
	start(game: string): void;
	/** Closes it, back to the lobby, and gives Back up. */
	stop(): void;
}

/** `claimBack` is a layer's way to take Back (Escape, B), so that the first press only closes it. */
export function createChanging(claimBack: (onBack: () => void) => () => void): Changing {
	const state = createStore<string | null>(null);
	let release: (() => void) | undefined;
	const stop = (): void => {
		release?.();
		release = undefined;
		state.set(null);
	};
	return {
		subscribe: state.subscribe,
		get state() {
			return state.state;
		},
		start(game) {
			if (state.state !== null) return;
			release = claimBack(stop);
			state.set(game);
		},
		stop,
	};
}
