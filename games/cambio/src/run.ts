// How the player's run goes in the microgame on screen, as its state says it: the moments its goal
// asks for, those cleared so far, the points past the goal, whether the goal is met, which passes
// the microgame and keeps the heart whatever comes after, whether the run ended on a miss, before
// the goal or past it, and the perfects in a row where the microgame counts them. Every rule is the
// simulation's: this only reads its state.
import type { Scene } from './runner';
import {
	APILA_FELL,
	BAJAR_BROKE,
	CARRIL_CRASHED,
	CUERDA_TANGLED,
	INFLA_POPPED,
	INFLA_SHORT,
	MICROGAME,
	PUENTE_LONG,
	PUENTE_SHORT,
	SALTO_FELL,
	TRONCO_HIT,
	type Tally,
} from './sim';

export interface Run {
	/**
	 * The moments the goal asks for: the balloons, the jumps, the obstacles, the boxes, the gaps
	 * crossed, the platforms reached, the knives stuck or the black rings broken through.
	 */
	readonly goal: number;
	/** The moments cleared so far. */
	readonly cleared: number;
	/** The points so far: a moment cleared past the goal is one. */
	readonly extra: number;
	/** The goal is cleared: the microgame is passed, whatever comes after. */
	readonly met: boolean;
	/**
	 * The run ended on a miss: a balloon popped or let go short, tangled, crashed, a box fallen, a
	 * stick short or long, a jump fallen, a knife bounced off, a smash into a black part.
	 */
	readonly missed: boolean;
	/**
	 * The perfects in a row, the last moment cleared's included, where the microgame counts them,
	 * Apila's and El salto's: 0 after one that isn't, and in the others.
	 */
	readonly streak: number;
}

const runFrom = ({ goal, cleared }: Tally, missed: boolean, streak = 0): Run => ({
	goal,
	cleared,
	extra: Math.max(0, cleared - goal),
	met: cleared >= goal,
	missed,
	streak,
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
			return runFrom(
				MICROGAME.apila.tally(scene.state),
				scene.state.status === APILA_FELL,
				scene.state.streak,
			);
		case 'puente': {
			const { status } = scene.state;
			return runFrom(
				MICROGAME.puente.tally(scene.state),
				status === PUENTE_SHORT || status === PUENTE_LONG,
			);
		}
		case 'salto':
			return runFrom(
				MICROGAME.salto.tally(scene.state),
				scene.state.status === SALTO_FELL,
				scene.state.streak,
			);
		case 'tronco':
			return runFrom(MICROGAME.tronco.tally(scene.state), scene.state.status === TRONCO_HIT);
		case 'bajar':
			return runFrom(MICROGAME.bajar.tally(scene.state), scene.state.status === BAJAR_BROKE);
	}
}
