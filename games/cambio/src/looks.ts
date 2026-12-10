// Where each microgame's pieces go on the stage, from the simulation's state: the square is 360
// units a side, a scene of 360 by 300 at its foot with 60 of sky over it, so that its top is at -60,
// and a frame draws between the state before the last step and the last one, `alpha` of the way.
// Only the drawing lives here; every rule is the simulation's.
import {
	CUERDA_PASSED,
	CUERDA_TANGLED,
	ESTACIONA,
	ESTACIONA_CRASHED,
	ESTACIONA_MOVING,
	ESTACIONA_SHORT,
	INFLA,
	INFLA_POPPED,
	INFLA_SHORT,
	type CuerdaState,
	type EstacionaState,
	type InflaState,
} from './sim';

/** The square's view box: its 360 units a side, from 60 over the scene's top. */
export const STAGE_VIEW = '0 -60 360 360';

const lerp = (from: number, to: number, alpha: number): number => from + (to - from) * alpha;

/** The balloon's mouth, on the hose's end: a balloon grows up and out from it. */
export const MOUTH = { x: 262, y: 192 } as const;
/** A balloon the size of level 1's outline: its middle's height over its mouth, and its radii. */
const FULL = { rise: 64, rx: 46, ry: 54 } as const;

export interface Ellipse {
	readonly cx: number;
	readonly cy: number;
	readonly rx: number;
	readonly ry: number;
}

/** A balloon `scale` times the size of level 1's outline, on the mouth. */
export function balloonAt(scale: number): Ellipse {
	return {
		cx: MOUTH.x,
		cy: MOUTH.y - FULL.rise * scale,
		rx: FULL.rx * scale,
		ry: FULL.ry * scale,
	};
}

/** A size in the simulation's millionths, as a share of level 1's outline's. */
const scaleOf = (size: number): number => size / INFLA.target;

export interface InflaLook {
	/** The balloon's size, as a share of level 1's outline's, which the drawing scales by. */
	readonly scale: number;
	/** The outline to let go on, and the good zone's edges around it, as the same shares. */
	readonly target: number;
	readonly low: number;
	readonly high: number;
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
	const target = state.targets[Math.min(state.n, state.targets.length - 1)] ?? INFLA.target;
	return {
		scale: scaleOf(size),
		target: scaleOf(target),
		low: scaleOf(target - INFLA.band),
		high: scaleOf(target + INFLA.band),
		held: state.held,
		popped: state.status === INFLA_POPPED,
		flat: state.status === INFLA_SHORT,
		done: state.n,
		count: state.targets.length,
	};
}

/** Where the car's front starts, and where the farthest space ends, its post still on the stage. */
const ROAD_START = 122;
const ROAD_END = 338;
const FARTHEST = ESTACIONA.markMin + ESTACIONA.markStep * ESTACIONA.markSteps + ESTACIONA.half;

/** Where on the stage, across, a car's front is `pos` millionths along the road. */
export const roadX = (pos: number): number =>
	ROAD_START + (pos * (ROAD_END - ROAD_START)) / FARTHEST;

export interface EstacionaLook {
	/** The car's front. */
	readonly front: number;
	/**
	 * The space's middle, where the car is drawn parked, and its two ends: past the far one, it
	 * crashes.
	 */
	readonly mark: number;
	readonly near: number;
	readonly far: number;
	/** Moving, and how: braking, or still driving on, which the speed lines trail. */
	readonly braking: boolean;
	readonly speeding: boolean;
	readonly crashed: boolean;
	readonly short: boolean;
}

export function estacionaLook(
	before: EstacionaState,
	state: EstacionaState,
	alpha: number,
): EstacionaLook {
	const moving = state.status === ESTACIONA_MOVING;
	return {
		front: roadX(lerp(before.pos, state.pos, alpha)),
		mark: roadX(state.mark),
		near: roadX(state.mark - state.half),
		far: roadX(state.mark + state.half),
		braking: moving && state.braking,
		speeding: moving && !state.braking,
		crashed: state.status === ESTACIONA_CRASHED,
		short: state.status === ESTACIONA_SHORT,
	};
}

/** The turners' hands, which hold the rope's ends. */
export const HANDS = { left: 76, right: 284, y: 222 } as const;
/** How far under the hands the rope's middle hangs at the foot of its turn, under the feet. */
const SAG = 24;
/** How high a jump lifts the jumper, at its top. */
const JUMP_HEIGHT = 35;
/** The jumper stretched in the air, and squashed as it lands, across and up. */
const STRETCH = { x: 0.94, y: 1.08 } as const;
const SQUASH = { x: 1.14, y: 0.84 } as const;
/** The steps from landing to the deepest squash, and from there back to standing. */
const SQUASH_IN = 5;
const SQUASH_OUT = 8;

export interface Squash {
	readonly x: number;
	readonly y: number;
}

export interface CuerdaLook {
	/** How far the rope is through its turn: 0 under the feet, a half over the head. */
	readonly turn: number;
	/**
	 * How it bows from the hands: 1 at the foot of its turn, under the feet, down to -3 at its top,
	 * three times as high over them.
	 */
	readonly bow: number;
	/** The control point of the curve through the hands that draws it so. */
	readonly controlY: number;
	/** In front of the jumper, under the hands. */
	readonly front: boolean;
	/** How high the jumper's feet are off the ground. */
	readonly lift: number;
	/** How the jumper's squashed, from its feet. */
	readonly squash: Squash;
	readonly tangled: boolean;
	readonly passed: boolean;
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

/** How the rope bows `turn` of the way through it: evenly up from the feet and back down. */
export const bowOf = (turn: number): number => 1 - 8 * Math.min(turn, 1 - turn);

/** How high a jump of `air` steps is, `up` steps before it lands. */
const liftOf = (up: number, air: number): number =>
	up <= 0 || air <= 0 ? 0 : Math.sin((Math.PI * (air - up)) / air) * JUMP_HEIGHT;

/** How the jumper's squashed at step `tick`: stretched in the air, then squashed after landing. */
export function squashAt(state: CuerdaState, tick: number): Squash {
	if (state.up > 0) return STRETCH;
	if (state.jumpAt < 0) return { x: 1, y: 1 };
	const since = Math.max(0, tick - state.jumpAt - state.airTicks);
	const amount =
		since < SQUASH_IN ? since / SQUASH_IN : Math.max(0, 1 - (since - SQUASH_IN) / SQUASH_OUT);
	return { x: lerp(1, SQUASH.x, amount), y: lerp(1, SQUASH.y, amount) };
}

export function cuerdaLook(before: CuerdaState, state: CuerdaState, alpha: number): CuerdaLook {
	const tick = lerp(before.tick, state.tick, alpha);
	const turn = turnAt(state.passes, tick);
	const bow = bowOf(turn);
	// Cleared, it lands at once to jump for joy, never hanging where its last jump left it.
	const passed = state.status === CUERDA_PASSED;
	return {
		turn,
		bow,
		controlY: HANDS.y + 2 * SAG * bow,
		front: bow >= 0,
		lift: passed
			? 0
			: lerp(liftOf(before.up, state.airTicks), liftOf(state.up, state.airTicks), alpha),
		squash: passed ? { x: 1, y: 1 } : squashAt(state, tick),
		tangled: state.status === CUERDA_TANGLED,
		passed,
		cleared: state.next,
		count: state.passes.length,
	};
}
