// Where each microgame's pieces go on the stage, from the simulation's state: the square is 360
// units a side, a scene of 360 by 300 at its foot with 60 of sky over it, so that its top is at -60,
// and a frame draws between the state before the last step and the last one, `alpha` of the way.
// Only the drawing lives here; every rule is the simulation's.
import {
	APILA,
	APILA_FELL,
	APILA_PASSED,
	APILA_PLAYING,
	apilaHanging,
	apilaSway,
	apilaTop,
	CARRIL_CRASHED,
	CARRIL_PASSED,
	CARRIL_RIDING,
	CUERDA_PASSED,
	CUERDA_TANGLED,
	ESTACIONA,
	ESTACIONA_CRASHED,
	ESTACIONA_MOVING,
	ESTACIONA_SHORT,
	INFLA,
	INFLA_POPPED,
	INFLA_SHORT,
	type ApilaState,
	type CarrilState,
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

/** The bike's front, which an obstacle starts to pass as it reaches it. */
export const BIKE_FRONT = 118;
/** Each lane's ground line: the near one, the bike's first, and the far one. */
export const LANE_Y = [274, 228] as const;
/** An obstacle's width. */
export const OBSTACLE_WIDTH = 28;
/** How far an obstacle goes while it passes the bike, from its front to its back: the two lengths. */
const PASSING = 48 + OBSTACLE_WIDTH;
/** The steps the bike takes to swerve to the other lane: the simulation moves it at once. */
const SWERVE = 4;

/** A lane's ground line. */
export const laneY = (lane: number): number => (lane === 1 ? LANE_Y[1] : LANE_Y[0]);

export interface Obstacle {
	/** Which one, in the order they come: a cone, then a box, in turn. */
	readonly k: number;
	/** Its left side across, and its lane. */
	readonly x: number;
	readonly lane: number;
	/** The bike crashed into it. */
	readonly hit: boolean;
}

export interface CarrilLook {
	/** The bike's ground line, between the lanes as it swerves. */
	readonly y: number;
	readonly lane: number;
	/** The obstacles on the stage. */
	readonly obstacles: readonly Obstacle[];
	/** How far the road has gone by, which its dashes follow. */
	readonly road: number;
	readonly riding: boolean;
	readonly crashed: boolean;
	readonly passed: boolean;
	/** The obstacles past, and how many there are. */
	readonly cleared: number;
	readonly count: number;
}

export function carrilLook(before: CarrilState, state: CarrilState, alpha: number): CarrilLook {
	const tick = lerp(before.tick, state.tick, alpha);
	// An obstacle reaches the bike's front at its step, and is past its back `span` steps later.
	const perStep = PASSING / state.span;
	const crashed = state.status === CARRIL_CRASHED;
	const obstacles: Obstacle[] = [];
	for (const [k, at] of state.at.entries()) {
		const x = BIKE_FRONT + (at - tick) * perStep;
		if (x > 360 || x + OBSTACLE_WIDTH < 0) continue;
		obstacles.push({ k, x, lane: state.lanes[k] ?? 0, hit: crashed && k === state.next });
	}
	const since = state.movedAt < 0 ? SWERVE : tick - state.movedAt;
	const swerved = Math.min(1, Math.max(0, since / SWERVE));
	return {
		y: lerp(laneY(1 - state.lane), laneY(state.lane), swerved),
		lane: state.lane,
		obstacles,
		road: tick * perStep,
		riding: state.status === CARRIL_RIDING,
		crashed,
		passed: state.status === CARRIL_PASSED,
		cleared: state.next,
		count: state.at.length,
	};
}

/** Apila's ground, a box's height, and the top of a box hanging from the crane. */
export const APILA_GROUND = 250;
export const BOX_HEIGHT = 30;
export const HANG_TOP = 22;
/** The base's top: the tower's first box stands on it. */
const BASE_TOP = 238;

/** The top of the tower's box at `height`: 1 for the first, on the base; 0 for the base. */
export const boxTop = (height: number): number => BASE_TOP - height * BOX_HEIGHT;

/** Across the square, a position in the simulation's millionths of the stage. */
const across = (millionths: number): number => (millionths * 360) / 1_000_000;

/** The base's middle, across. */
export const APILA_BASE = across(APILA.base);

export interface ApilaLook {
	/** A box's width, and the base's, the same. */
	readonly width: number;
	/** Each landed box's middle across, from the bottom, as the tower sways. */
	readonly tower: readonly number[];
	/** The box hanging from the crane or falling from it: its middle across and its top. */
	readonly box: { readonly x: number; readonly y: number } | null;
	/** The trolley across, which carries the box. */
	readonly trolley: number;
	/** The box that fell off: its middle and top where it landed, and the side it tumbles to. */
	readonly fell: { readonly x: number; readonly y: number; readonly side: 1 | -1 } | null;
	/** The remote's button, down while a box falls. */
	readonly pressed: boolean;
	readonly passed: boolean;
	/** The boxes landed, and how many make the tower. */
	readonly placed: number;
	readonly count: number;
}

export function apilaLook(before: ApilaState, state: ApilaState, alpha: number): ApilaLook {
	const k = state.placed.length;
	const tower = state.placed.map((placed, j) =>
		across(
			placed +
				lerp(apilaSway(state, j + 1, before.tick), apilaSway(state, j + 1, state.tick), alpha),
		),
	);
	const playing = state.status === APILA_PLAYING;
	let box: ApilaLook['box'] = null;
	let trolley = across(state.dropX);
	if (playing && state.falling > 0) {
		// From the hook down to where it lands, faster and faster.
		const left = lerp(before.falling > 0 ? before.falling : state.fallTicks, state.falling, alpha);
		const fallen = 1 - left / state.fallTicks;
		box = { x: trolley, y: HANG_TOP + (boxTop(k + 1) - HANG_TOP) * fallen * fallen };
	} else if (playing && state.tick >= state.from) {
		const at = (tick: number): number =>
			apilaHanging(state, k, state.from, Math.max(tick, state.from));
		trolley = across(lerp(at(before.tick), at(state.tick), alpha));
		box = { x: trolley, y: HANG_TOP };
	} else if (playing && k > 0) {
		// Between a landing and the next box: the trolley goes back to the end it comes in from.
		const pause = state.pauseTicks;
		const back = (lerp(before.tick, state.tick, alpha) - (state.from - pause)) / pause;
		const end = apilaHanging(state, k, state.from, state.from);
		trolley = across(lerp(state.dropX, end, Math.min(1, Math.max(0, back))));
	}
	return {
		width: across(2 * state.half),
		tower,
		box,
		trolley,
		fell:
			state.status === APILA_FELL
				? {
						x: across(state.dropX),
						y: boxTop(k + 1),
						side: state.dropX < apilaTop(state, state.tick) ? -1 : 1,
					}
				: null,
		pressed: playing && state.falling > 0,
		passed: state.status === APILA_PASSED,
		placed: k,
		count: APILA.boxes,
	};
}
