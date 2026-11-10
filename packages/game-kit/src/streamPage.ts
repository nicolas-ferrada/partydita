// Whether a game's screen is a stream page, as its frame tells every piece of game-kit drawn under
// it, so that a piece leaves out what a stream has no use for, as a first-time tip, with no word
// from the game. The game tells its frame, from what it reads of the room (`screenRoomOf`).
import { getContext, setContext } from 'svelte';

const ON_STREAM = Symbol('on a stream page');

const NEVER = (): boolean => false;

/**
 * Tells every piece drawn under the calling component whether its screen is a stream page, as
 * `onStream` says now and on every change.
 */
export function tellOnStream(onStream: () => boolean): void {
	setContext(ON_STREAM, onStream);
}

/**
 * Whether the calling piece's screen is a stream page, now and on every change, as a frame over it
 * tells: never under none, as in a lobby.
 */
export function onStreamPage(): () => boolean {
	return getContext<(() => boolean) | undefined>(ON_STREAM) ?? NEVER;
}
