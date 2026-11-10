// The room's audience, as a game's frame tells every piece of game-kit drawn under it, so that a
// piece shows it with no word from the game, as the audience's top on the game's end. The game tells
// its frame, from what it reads of the room (`screenRoomOf`).
import { getContext, setContext } from 'svelte';
import type { GameCrowd } from './context';

const CROWD = Symbol('the room’s audience');

const NONE = (): GameCrowd | null => null;

/**
 * Tells every piece drawn under the calling component the room's audience, as `crowd` says now and
 * on every change.
 */
export function tellCrowd(crowd: () => GameCrowd | null): void {
	setContext(CROWD, crowd);
}

/**
 * The room's audience, now and on every change, as a frame over the calling piece tells: none under
 * none, as in a lobby.
 */
export function crowdUnder(): () => GameCrowd | null {
	return getContext<(() => GameCrowd | null) | undefined>(CROWD) ?? NONE;
}
