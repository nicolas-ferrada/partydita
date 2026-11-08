// Where an avatar finds a 3D character's portrait. The app renders each character's once, as an
// image it keeps for the page, and provides them here as it starts: ui renders none itself, so it
// holds neither the plaza nor Three.js. An avatar finds them here rather than in its props because
// a game draws the same avatar in a Svelte tree of its own, which the app's context doesn't reach
// and which knows nothing of portraits, and because a character's portrait is one for the whole
// page, whichever screen shows it.
import type { Character, CharacterKey } from '@partydita/protocol';

/** The characters' portraits, as an avatar asks for them. */
export interface Portraits {
	/**
	 * Calls `show` with the address of the portrait of `character`, which `key` names, as an image:
	 * at once, and again once it changes. Null until it's rendered, and if it can't be. Asking
	 * starts rendering it, once per key. Returns the function that stops calling.
	 */
	watch(key: CharacterKey, character: Character, show: (src: string | null) => void): () => void;
}

let provided: Portraits | undefined;

/**
 * Every avatar draws a character's portrait from `portraits` from now on, and with none, the
 * initial. The app provides them once, as it starts.
 */
export function providePortraits(portraits: Portraits | undefined): void {
	provided = portraits;
}

/** The portraits provided, if any. */
export const providedPortraits = (): Portraits | undefined => provided;
