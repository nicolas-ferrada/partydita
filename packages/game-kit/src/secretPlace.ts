// The game's place, as a game's frame tells the secret card drawn in it: the card goes anywhere on
// the screen where the place leaves a margin beside it, and within the place otherwise.
import { getContext, setContext } from 'svelte';

export interface SecretPlace {
	/** The game's place on the screen, which the card sits in or beside, once it's drawn. */
	place(): HTMLElement | undefined;
}

const PLACE = Symbol('the secret card’s place');

const NOWHERE: SecretPlace = { place: () => undefined };

/** Tells a secret card drawn under the calling component its place. */
export function tellSecretPlace(place: SecretPlace): void {
	setContext(PLACE, place);
}

/** The calling card's place, as a frame over it tells: none under none, as in a test. */
export function secretPlaceOf(): SecretPlace {
	return getContext<SecretPlace | undefined>(PLACE) ?? NOWHERE;
}
