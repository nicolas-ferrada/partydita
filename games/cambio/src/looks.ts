// Where each microgame's pieces go on the stage, from the simulation's state: the square is 100
// units a side, its top left 0, and a frame draws between the state before the last step and the
// last one, `alpha` of the way. Only the drawing lives here; every rule is the simulation's.
import {
	CUERDA_TANGLED,
	ESTACIONA_CRASHED,
	ESTACIONA_SHORT,
	INFLA,
	INFLA_POPPED,
	INFLA_SHORT,
	type CuerdaState,
	type EstacionaState,
	type InflaState,
} from './sim';

const lerp = (from: number, to: number, alpha: number): number => from + (to - from) * alpha;

/** The stage's units for the simulation's millionths of it. */
const unitsOf = (millionths: number): number => millionths / 10_000;

/** Where the balloon's mouth is, on the pump's hose: the balloon grows up from it. */
export const NOZZLE_Y = 92;

/** A balloon of `size`, sitting on the nozzle: its middle's height and its radius. */
function balloonAt(size: number): { readonly cy: number; readonly r: number } {
	const r = unitsOf(size) / 2;
	return { cy: NOZZLE_Y - r * 1.08, r };
}

export interface InflaLook {
	/** The balloon: its middle's height and its radius. */
	readonly cy: number;
	readonly r: number;
	/** The dotted outline to let go on, and the good zone around it, in radius. */
	readonly target: { readonly cy: number; readonly r: number; readonly band: number };
	readonly held: boolean;
	readonly popped: boolean;
	/** Let go short: it goes flat. */
	readonly flat: boolean;
	/** The balloons done, and how many there are: two at level 3. */
	readonly done: number;
	readonly count: number;
}

export function inflaLook(before: InflaState, state: InflaState, alpha: number): InflaLook {
	// A new balloon starts small at once, never shrinking from the last one.
	const size = before.n === state.n ? lerp(before.size, state.size, alpha) : state.size;
	const targetSize = state.targets[Math.min(state.n, state.targets.length - 1)] ?? INFLA.target;
	return {
		...balloonAt(size),
		target: { ...balloonAt(targetSize), band: unitsOf(INFLA.band) / 2 },
		held: state.held,
		popped: state.status === INFLA_POPPED,
		flat: state.status === INFLA_SHORT,
		done: state.n,
		count: state.targets.length,
	};
}

/** Where the road starts: the car's front at the start, and how far a millionth of it goes. */
const ROAD_START = 80;
const ROAD_SCALE = 0.75;

/** The height on the stage of a car's front `pos` millionths along the road. */
export const roadY = (pos: number): number => ROAD_START - unitsOf(pos) * ROAD_SCALE;

/** How long a car is, in units. */
export const CAR_LENGTH = 17;

export interface EstacionaLook {
	/** The player's car's front, and the car ahead's rear, which it crashes into. */
	readonly front: number;
	readonly ahead: number;
	/** The space's lines: where the front must stop, from the far one to the near one. */
	readonly far: number;
	readonly near: number;
	readonly braking: boolean;
	readonly crashed: boolean;
	readonly short: boolean;
}

export function estacionaLook(
	before: EstacionaState,
	state: EstacionaState,
	alpha: number,
): EstacionaLook {
	const far = roadY(state.mark + state.half);
	return {
		front: roadY(lerp(before.pos, state.pos, alpha)),
		ahead: far,
		far,
		near: roadY(state.mark - state.half),
		braking: state.braking,
		crashed: state.status === ESTACIONA_CRASHED,
		short: state.status === ESTACIONA_SHORT,
	};
}

/** The ground the jumper stands on, the turners' hands, and how high the rope swings over them. */
export const GROUND_Y = 90;
export const HANDS_Y = 58;
const ROPE_TOP = 8;
/** How high a jump goes, at its top. */
const JUMP_HEIGHT = 20;

export interface CuerdaLook {
	/** How far the rope is through its turn: 0 under the feet, a half over the head. */
	readonly turn: number;
	/** The rope's middle's height, and the control point that draws it through there. */
	readonly ropeY: number;
	readonly controlY: number;
	/** In front of the jumper, on the lower half of its turn. */
	readonly front: boolean;
	/** How high the jumper's feet are off the ground. */
	readonly lift: number;
	readonly tangled: boolean;
	/** The passes cleared, and how many there are. */
	readonly cleared: number;
	readonly count: number;
}

/** How far through its turn the rope is at step `tick`, from the passes under the feet. */
export function turnAt(passes: readonly number[], tick: number): number {
	const first = passes[0] ?? 0;
	const second = passes[1] ?? first + 54;
	// Before the first pass and after the last, it turns as it did next to them.
	let from = first - (second - first);
	let to = first;
	for (const [k, pass] of passes.entries()) {
		if (tick < pass) break;
		from = pass;
		to = passes[k + 1] ?? pass + (pass - (passes[k - 1] ?? from));
	}
	if (to <= from) return 0;
	const turn = (tick - from) / (to - from);
	return turn - Math.floor(turn);
}

/** How high a jump of `air` steps is, `up` steps before it lands. */
const liftOf = (up: number, air: number): number =>
	up <= 0 || air <= 0 ? 0 : Math.sin((Math.PI * (air - up)) / air) * JUMP_HEIGHT;

export function cuerdaLook(before: CuerdaState, state: CuerdaState, alpha: number): CuerdaLook {
	const turn = turnAt(state.passes, lerp(before.tick, state.tick, alpha));
	const middle = (GROUND_Y + ROPE_TOP) / 2;
	const amplitude = (GROUND_Y - ROPE_TOP) / 2;
	const ropeY = middle + amplitude * Math.cos(2 * Math.PI * turn);
	return {
		turn,
		ropeY,
		controlY: 2 * ropeY - HANDS_Y,
		front: turn < 0.25 || turn > 0.75,
		lift: lerp(liftOf(before.up, state.airTicks), liftOf(state.up, state.airTicks), alpha),
		tangled: state.status === CUERDA_TANGLED,
		cleared: state.next,
		count: state.passes.length,
	};
}
