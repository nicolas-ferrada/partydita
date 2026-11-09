// A game's exit, the room's game's and a round's alike: what it drew goes once its exit transition
// has played, or once the limit has passed, whatever happens, so that a game that never settles can't
// hold its place.
import type { Timers } from '@partydita/core';
import type { MountedGame } from '@partydita/game-kit';

/**
 * The longest a game's exit may play, in milliseconds: one that hasn't settled by then is taken
 * away anyway, so that a game that never settles can't hold its screen.
 */
export const EXIT_LIMIT_MS = 2_000;

/** Unmounts `game`, and calls `done` once, as its exit has played or the limit has passed. */
export function exitThen(game: MountedGame, timers: Timers, done: () => void): void {
	let over = false;
	const finish = (): void => {
		if (over) return;
		over = true;
		timers.clearTimeout(timer);
		done();
	};
	const timer = timers.setTimeout(finish, EXIT_LIMIT_MS);
	try {
		game.unmount().then(finish, finish);
	} catch {
		finish();
	}
}
