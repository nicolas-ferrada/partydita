// The app's card that asks a player in a public room whether they play with their family, on the
// podium of a game they played, as a game's frame tells game-kit's pieces under it: whether it
// shows now and on every change, and its two presses. The app decides when it shows and what its
// button does; game-kit's end only draws it, after its actions, so that it never comes before
// "Play again".
import { getContext, setContext } from 'svelte';
import type { Readable } from './context';

/** The card: whether it shows, now and on every change, and its presses. */
export interface FamilyCard extends Readable<boolean> {
	/**
	 * "Invite your family", called straight from the press, which a browser needs to share or copy:
	 * the app invites to the player's own room and takes them there. Only while it shows.
	 */
	go(): void;
	/** The close, "Not now": puts it away. */
	close(): void;
}

const FAMILY = Symbol('the app’s family card');

const NONE = (): FamilyCard | undefined => undefined;

/**
 * Tells every piece drawn under the calling component the app's family card, as `family` says now
 * and on every change: undefined where the app offers none.
 */
export function tellFamily(family: () => FamilyCard | undefined): void {
	setContext(FAMILY, family);
}

/** The app's family card, as a frame over the calling piece tells: none under none. */
export function familyUnder(): () => FamilyCard | undefined {
	return getContext<(() => FamilyCard | undefined) | undefined>(FAMILY) ?? NONE;
}
