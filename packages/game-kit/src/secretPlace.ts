// The game's place, as a game's frame tells the secret card drawn in it, and the room the card takes
// there, as the card tells the frame back: where the card sits in the place, rather than over the
// margin beside it, the frame makes room for it along one of the place's edges, so that it never
// covers a control.
import { getContext, setContext } from 'svelte';
import type { CardRoom } from './secretCorners';

export interface SecretPlace {
	/** The game's place on the screen, which the card sits in or beside, once it's drawn. */
	place(): HTMLElement | undefined;
	/** The card takes `room` in the place, or none, as it sits over a margin or goes. */
	take(room: CardRoom | null): void;
}

const PLACE = Symbol('the secret card’s place');

const NOWHERE: SecretPlace = { place: () => undefined, take() {} };

/** Tells a secret card drawn under the calling component its place, and how to make room in it. */
export function tellSecretPlace(place: SecretPlace): void {
	setContext(PLACE, place);
}

/** The calling card's place, as a frame over it tells: none under none, as in a test. */
export function secretPlaceOf(): SecretPlace {
	return getContext<SecretPlace | undefined>(PLACE) ?? NOWHERE;
}
