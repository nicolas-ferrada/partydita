// Where the games are launched from, at the plaza's table where every game is played: the host picks
// one of them through the room, which holds the pick for everyone, and everyone there sees its
// lobby. The host may go back from that lobby to the choice to change the pick: until the room holds
// another, the host sees the choice, and everyone else the lobby of the pick the room still holds.
// The choice is a grid of the games' tiles, the modes first.
import {
	selectGame,
	type Action,
	type SelectedGame,
	type SelectGameErrorCode,
} from '@partydita/protocol';
import type { ListedGame } from './registry';
import { createStore } from './store';
import type { Readable } from '@partydita/game-kit';

/** The game the room picked, if it's one of `games` and can be played here. */
export function pickAmong(
	games: readonly ListedGame[],
	selected: SelectedGame | null,
): ListedGame | undefined {
	return games.find((game) => game.id === selected?.id && game.entry.available);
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

/** The room's action that picks `game` at its defaults, which its own lobby then sets. */
export function pickGame(game: ListedGame): Action<SelectGameErrorCode> | null {
	// The awards aren't picked: the host starts them.
	return game.id === 'awards' ? null : selectGame(game.id);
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
