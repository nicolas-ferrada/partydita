// Where a family of games is launched from, as a plaza's table that hosts several: the host picks
// one of them through the room, which holds the pick for everyone, and everyone there sees its
// lobby. The host may go back from that lobby to the choice to change the pick: until the room holds
// another, the host sees the choice, and everyone else the lobby of the pick the room still holds.
import {
	selectGame,
	type Action,
	type SelectedGame,
	type SelectGameErrorCode,
} from '@partydita/protocol';
import type { ListedGame } from './registry';

/** The game the room picked, if it's one of `games` and can be played here. */
export function pickAmong(
	games: readonly ListedGame[],
	selected: SelectedGame | null,
): ListedGame | undefined {
	return games.find((game) => game.id === selected?.id && game.entry.available);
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
