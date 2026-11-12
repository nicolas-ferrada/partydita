// While the players write a category each, as the production client reads it: whether the player
// is done, and what their field holds again after the room opened again. How many are done is
// game-kit's who's-done row's count.
import type { TuttiFruttiView } from '@partydita/protocol';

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
