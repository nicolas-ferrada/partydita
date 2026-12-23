// How the player's run goes in the microgame on screen, as its state says it: the moments its goal
// asks for, those cleared so far, the points past the goal, whether the goal was met, which passes
// the microgame and keeps the heart whatever comes after, whether a miss before it cost the heart,
// which plays on all the same, whether the world holds still after a miss, and the perfects in a row
// where the microgame counts them. Every rule is the simulation's: this only reads its state.
import type { Scene } from './runner';
import { MICROGAME, type Microgame, type Playing } from './sim';

export interface Run {
	/**
	 * The moments the goal asks for: the balloons, the jumps, the obstacles, the boxes, the gaps
	 * crossed, the platforms reached or the knives stuck.
	 */
	readonly goal: number;
	/** The moments cleared so far. */
	readonly cleared: number;
	/** The points so far: a moment cleared past the goal is one, after a miss before it too. */
	readonly extra: number;
	/** The goal was cleared with no miss before it: the microgame is passed, whatever comes after. */
	readonly met: boolean;
	/** A miss came before the goal: the microgame is failed, which costs its heart, and plays on. */
	readonly missed: boolean;
	/** The world holds still after a miss, to see what went wrong. */
	readonly hurt: boolean;
	/**
	 * The perfects in a row, the last moment cleared's included, where the microgame counts them,
	 * Apila's and El salto's: 0 after one that isn't, and in the others.
	 */
	readonly streak: number;
}

export function runOf({ id, state }: Scene): Run {
	// The scene's id names its state's type: the union of them can't say so.
	const { goal, cleared } = (MICROGAME[id] as Microgame<Playing>).tally(state);
	return {
		goal,
		cleared,
		extra: Math.max(0, cleared - goal),
		met: cleared >= goal && !state.missed,
		missed: state.missed,
		hurt: state.hurt > 0,
		streak: 'streak' in state ? state.streak : 0,
	};
}
