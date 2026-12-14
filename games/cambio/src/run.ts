// How the player's run goes in the microgame on screen, as its state says it: the moments its goal
// asks for, those cleared so far, the points past the goal, whether the goal is met, which passes
// the microgame and keeps the heart whatever comes after, and whether the run ended on a miss,
// before the goal or past it. Every rule is the simulation's: this only reads its state.
import type { Scene } from './runner';
import {
	APILA_FELL,
	CARRIL_CRASHED,
	CUERDA_TANGLED,
	INFLA_POPPED,
	INFLA_SHORT,
	MICROGAME,
	type Tally,
} from './sim';

export interface Run {
	/** The moments the goal asks for: the balloons, the jumps, the obstacles or the boxes. */
	readonly goal: number;
	/** The moments cleared so far. */
	readonly cleared: number;
	/** The points so far: a moment cleared past the goal is one. */
	readonly extra: number;
	/** The goal is cleared: the microgame is passed, whatever comes after. */
	readonly met: boolean;
	/** The run ended on a miss: a balloon popped or let go short, tangled, crashed, a box fallen. */
	readonly missed: boolean;
}

const runFrom = ({ goal, cleared }: Tally, missed: boolean): Run => ({
	goal,
	cleared,
	extra: Math.max(0, cleared - goal),
	met: cleared >= goal,
	missed,
});

export function runOf(scene: Scene): Run {
	switch (scene.id) {
		case 'infla': {
			const { status } = scene.state;
			return runFrom(
				MICROGAME.infla.tally(scene.state),
				status === INFLA_POPPED || status === INFLA_SHORT,
			);
		}
		case 'cuerda':
			return runFrom(MICROGAME.cuerda.tally(scene.state), scene.state.status === CUERDA_TANGLED);
		case 'carril':
			return runFrom(MICROGAME.carril.tally(scene.state), scene.state.status === CARRIL_CRASHED);
		case 'apila':
			return runFrom(MICROGAME.apila.tally(scene.state), scene.state.status === APILA_FELL);
	}
}
