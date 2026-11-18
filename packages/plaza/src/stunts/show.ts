// The test build's show of the stunts: each of those it names in turn, every few seconds, on the
// first characters it picks, so that a tester sees them in the plaza and at the table, and the
// performance check measures the plaza's frames while they play.
import type { StuntMove } from './list';

/** How often the next one plays, in seconds: the longest one's length, and a breath. */
export const SHOW_EVERY = 4.5;
/** How long after a launch the next one plays, in seconds: with its run back across the plaza. */
export const SHOW_LAUNCH_EVERY = 7;
/** How long before the first one plays, in seconds. */
const SHOW_FROM = 1;
/** How many characters each one plays on. */
export const SHOW_CAST = 6;

/** How long the show gives `move`, in seconds, before the next one plays. */
export const showTime = (move: StuntMove): number =>
	move.stunt === 'launched' ? SHOW_LAUNCH_EVERY : SHOW_EVERY;

/**
 * Plays each of `moves` in turn with `play`, the first a second in and the next once the show's
 * time for it is up (`showTime`), round and round: give it each frame's time step.
 */
export function createShow(
	moves: readonly StuntMove[],
	play: (move: StuntMove) => void,
): (dt: number) => void {
	let wait = SHOW_FROM;
	let next = 0;
	return (dt) => {
		if (moves.length === 0) return;
		wait -= dt;
		if (wait > 0) return;
		const move = moves[next % moves.length];
		next++;
		if (!move) return;
		wait += showTime(move);
		play(move);
	};
}
