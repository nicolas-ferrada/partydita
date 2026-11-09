// While the players write a category each, as the production client reads it: how many are done
// out of those who are in, whether the player is, and what their field holds again after the room
// opened again.
import type { TuttiFruttiView } from '@partydita/protocol';

/** "Done: x of y": who is done, out of the seated players who are in, and any done who stepped away. */
export function progressOf(
	view: Pick<TuttiFruttiView, 'players' | 'ready'>,
	away: (id: string) => boolean,
): { readonly done: number; readonly total: number } {
	return {
		done: view.ready.length,
		total: view.players.filter((id) => !away(id) || view.ready.includes(id)).length,
	};
}

/**
 * The player's category is in: the room counts them done, and their private view holds what they
 * wrote.
 */
export function doneOf(
	view: Pick<TuttiFruttiView, 'ready'>,
	you: string,
	category: string | null,
): boolean {
	return category !== null && view.ready.includes(you);
}

/**
 * What the field holds as the player's private view brings their category, as after the room opened
 * again: an empty field takes it back, unless one is on its way. Never over what the player typed.
 */
export function refilled(field: string, category: string | null, sending: boolean): string {
	return field === '' && category !== null && !sending ? category : field;
}
