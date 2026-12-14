// Where each microgame's pieces go on the stage, from the simulation's state: the square is 360
// units a side, a scene of 360 by 300 at its foot with 60 of sky over it, so that its top is at -60,
// and a frame draws between the state before the last step and the last one, `alpha` of the way.
// Only the drawing lives here; every rule is the simulation's.
import {
	APILA,
	APILA_FELL,
	APILA_PLAYING,
	apilaCut,
	apilaHanging,
	apilaSway,
	apilaTop,
	apilaWidth,
	BAJAR,
	BAJAR_BROKE,
	BAJAR_PLAYING,
	bajarBlack,
	bajarPos,
	bajarTurn,
	CARRIL_CRASHED,
	CARRIL_RIDING,
	CUERDA_CLEARED,
	CUERDA_TANGLED,
	INFLA,
	INFLA_POPPED,
	INFLA_SHORT,
	PUENTE,
	PUENTE_LONG,
	PUENTE_SHORT,
	puenteEdge,
	SALTO,
	SALTO_FELL,
	SALTO_PLAYING,
	saltoMid,
	TRONCO,
	TRONCO_HIT,
	TRONCO_PLAYING,
	type ApilaState,
	type BajarState,
	type CarrilState,
	type CuerdaState,
	type InflaState,
	type PuenteState,
	type SaltoState,
	type TroncoState,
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
	/** The balloons done, and how many there are: more than fit in the time. */
	readonly done: number;
	readonly count: number;
}

export function inflaLook(before: InflaState, state: InflaState, alpha: number): InflaLook {
	// A new balloon starts at its own size at once, never shrinking from the last one.
	const size = before.n === state.n ? lerp(before.size, state.size, alpha) : state.size;
	const target = state.targets[Math.min(state.n, state.targets.length - 1)] ?? INFLA.target;
	return {
		scale: scaleOf(size),
		target: scaleOf(target),
		low: scaleOf(target - state.band),
		high: scaleOf(target + state.band),
		held: state.held,
		popped: state.status === INFLA_POPPED,
		flat: state.status === INFLA_SHORT,
		done: state.n,
		count: state.targets.length,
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
	/** Every pass cleared, the one past the goal too: it lands at once, to jump for joy. */
	readonly finished: boolean;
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
	// Every pass cleared, it lands at once to jump for joy, never hanging where its last jump left it.
	const finished = state.status === CUERDA_CLEARED;
	return {
		turn,
		bow,
		controlY: HANDS.y + 2 * SAG * bow,
		front: bow >= 0,
		lift: finished
			? 0
			: lerp(liftOf(before.up, state.airTicks), liftOf(state.up, state.airTicks), alpha),
		squash: finished ? { x: 1, y: 1 } : squashAt(state, tick),
		tangled: state.status === CUERDA_TANGLED,
		finished,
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

/** Across the square, a position or a width in the simulation's millionths of the stage. */
const across = (millionths: number): number => (millionths * 360) / 1_000_000;

/** The base's middle, across. */
export const APILA_BASE = across(APILA.base);

/** A box across the square: its middle and its width. */
export interface Span {
	readonly x: number;
	readonly width: number;
}

/** How far a box that fell whole comes to rest past the tower's widest side, across. */
const BESIDE = 6;

export interface ApilaLook {
	/** The base's width, as wide as the first box; its middle is `APILA_BASE`. */
	readonly base: number;
	/** Each landed box, from the bottom, as the tower sways: its middle across and its width. */
	readonly tower: readonly Span[];
	/** The box hanging from the crane or falling from it: its middle across, its width and its top. */
	readonly box: (Span & { readonly y: number }) | null;
	/** The trolley across, which carries the box. */
	readonly trolley: number;
	/**
	 * What the last landing cut off, until the next box is let go: its middle and its width where it
	 * was as the box landed, its top there, how far down the ground is from there, and the side of the
	 * tower it falls on.
	 */
	readonly cut:
		(Span & { readonly y: number; readonly drop: number; readonly side: 1 | -1 }) | null;
	/**
	 * The box that fell whole: its middle, its width and its top where it landed, the middle it comes
	 * to rest at on the ground beside the tower, and the side it tumbles to.
	 */
	readonly fell:
		(Span & { readonly y: number; readonly rest: number; readonly side: 1 | -1 }) | null;
	/** The remote's button, down while a box falls. */
	readonly pressed: boolean;
	/** The perfects in a row, the top box's included: the top box glows while it's above 0. */
	readonly streak: number;
}

export function apilaLook(before: ApilaState, state: ApilaState, alpha: number): ApilaLook {
	const k = state.placed.length;
	const tower = state.placed.map((placed, j) => ({
		x: across(
			placed +
				lerp(apilaSway(state, j + 1, before.tick), apilaSway(state, j + 1, state.tick), alpha),
		),
		width: across(state.widths[j] ?? 0),
	}));
	const playing = state.status === APILA_PLAYING;
	// The box being played is as wide as the top of the tower.
	const width = across(apilaWidth(state));
	let box: ApilaLook['box'] = null;
	let trolley = across(state.dropX);
	if (playing && state.falling > 0) {
		// From the hook down to where it lands, faster and faster.
		const left = lerp(before.falling > 0 ? before.falling : state.fallTicks, state.falling, alpha);
		const fallen = 1 - left / state.fallTicks;
		box = { x: trolley, width, y: HANG_TOP + (boxTop(k + 1) - HANG_TOP) * fallen * fallen };
	} else if (playing && state.tick >= state.from) {
		const at = (tick: number): number =>
			apilaHanging(state, k, state.from, Math.max(tick, state.from));
		trolley = across(lerp(at(before.tick), at(state.tick), alpha));
		box = { x: trolley, width, y: HANG_TOP };
	} else if (playing && k > 0) {
		// Between a landing and the next box: the trolley goes back to the end it comes in from.
		const pause = state.pauseTicks;
		const back = (lerp(before.tick, state.tick, alpha) - (state.from - pause)) / pause;
		const end = apilaHanging(state, k, state.from, state.from);
		trolley = across(lerp(state.dropX, end, Math.min(1, Math.max(0, back))));
	}
	const piece = apilaCut(state);
	const cut: ApilaLook['cut'] =
		piece === null
			? null
			: {
					x: across(piece.mid),
					width: across(piece.width),
					y: boxTop(k),
					drop: APILA_GROUND - BOX_HEIGHT - boxTop(k),
					side: state.cut > 0 ? 1 : -1,
				};
	let fell: ApilaLook['fell'] = null;
	if (state.status === APILA_FELL) {
		const x = across(state.dropX);
		const side = state.dropX < apilaTop(state, state.tick) ? -1 : 1;
		// The tower's farthest edge on that side, the base's included, which it comes to rest past.
		const reach = [{ x: APILA_BASE, width: across(state.width) }, ...tower]
			.map((span) => span.x + (side * span.width) / 2)
			.reduce((far, edge) => (side * edge > side * far ? edge : far));
		fell = { x, width, y: boxTop(k + 1), rest: reach + side * (width / 2 + BESIDE), side };
	}
	return {
		base: across(state.width),
		tower,
		box,
		trolley,
		cut,
		fell,
		pressed: playing && state.falling > 0,
		streak: state.streak,
	};
}

/** A platform across the square, as the world scrolls: its index, its left side and its width. */
export interface Platform {
	readonly k: number;
	readonly x: number;
	readonly width: number;
}

/**
 * The platforms on the stage, `lefts` and `widths` in the simulation's millionths, scrolled so that
 * the world's `at` shows at `on` across the square.
 */
function platformsOn(
	lefts: readonly number[],
	widths: readonly number[],
	at: number,
	on: number,
): Platform[] {
	const platforms: Platform[] = [];
	for (const [k, left] of lefts.entries()) {
		const x = on + across(left - at);
		const width = across(widths[k] ?? 0);
		if (x <= 360 && x + width >= 0) platforms.push({ k, x, width });
	}
	return platforms;
}

/** El puente's platforms' top, and where across the stage keeps the hero, as it starts. */
export const CLIFF_TOP = 196;
export const HERO_AT = across(PUENTE.edge);

export interface PuenteLook {
	/** The platforms on the stage, the world scrolled to keep the hero at `HERO_AT`. */
	readonly platforms: readonly Platform[];
	/**
	 * The stick, from its foot on an edge: its foot across, its length, and its angle, 0 standing up
	 * from the edge and 90 lying across the gap. Null before the first hold.
	 */
	readonly stick: { readonly x: number; readonly length: number; readonly angle: number } | null;
	/** The button is held: the stick grows. */
	readonly held: boolean;
	/** The hero walks across the bridge to the far edge. */
	readonly walking: boolean;
	/** The stick fell short or long: how far the hero walks along it, to its tip, and falls. */
	readonly fell: { readonly walk: number } | null;
}

export function puenteLook(before: PuenteState, state: PuenteState, alpha: number): PuenteLook {
	const { n } = state;
	// The hero's place in the world: on the edge it stands at, or along the bridge it walks.
	let hero = puenteEdge(state, n);
	const walk = state.walking > 0 || (before.n === state.n && before.walking > 0);
	if (walk && n > 0) {
		const from = before.n === state.n ? before.walking : state.walkTicks;
		const walked = 1 - lerp(from, state.walking, alpha) / state.walkTicks;
		hero = lerp(puenteEdge(state, n - 1), puenteEdge(state, n), walked);
	}
	const on = (x: number): number => HERO_AT + across(x - hero);
	const missed = state.status === PUENTE_SHORT || state.status === PUENTE_LONG;
	const grown = before.held && state.held ? lerp(before.length, state.length, alpha) : state.length;
	let stick: PuenteLook['stick'] = null;
	if (state.held) {
		stick = { x: on(puenteEdge(state, n)), length: across(grown), angle: 0 };
	} else if (state.falling > 0) {
		// From standing up to lying across, faster and faster.
		const from = before.falling > 0 ? before.falling : state.fallTicks;
		const fallen = 1 - lerp(from, state.falling, alpha) / state.fallTicks;
		stick = {
			x: on(puenteEdge(state, n)),
			length: across(state.length),
			angle: 90 * fallen * fallen,
		};
	} else if (missed) {
		stick = { x: on(puenteEdge(state, n)), length: across(state.length), angle: 90 };
	} else if (n > 0 && state.length > 0) {
		// The bridge just crossed, until the next hold.
		stick = { x: on(puenteEdge(state, n - 1)), length: across(state.length), angle: 90 };
	}
	return {
		platforms: platformsOn(state.lefts, state.widths, hero, HERO_AT),
		stick,
		held: state.held,
		walking: walk && n > 0,
		fell: missed ? { walk: across(state.length) } : null,
	};
}

/** El salto's posts' top, the water's line, and where across the stage keeps the jumper. */
export const POST_TOP = 214;
export const WATER_Y = 262;
export const JUMPER_AT = across(SALTO.start);
/** How far a charge reaches when the jumper is squashed the most, half the stage, and how it's squashed then. */
const SQUASH_REACH = 500_000;
const CHARGED = { x: 1.24, y: 0.64 } as const;
/** How high a hop in place goes, and a jump at least, and how much higher for each unit it goes. */
const HOP = 10;
const LEAP = 18;
const LEAP_PER = 0.3;

export interface SaltoLook {
	/**
	 * The posts on the stage, the world scrolled to keep the jumper at `JUMPER_AT`, each with its
	 * middle across, where a landing is perfect.
	 */
	readonly platforms: readonly (Platform & { readonly mid: number })[];
	/** How wide the perfect landing's zone is, around each post's middle. */
	readonly perfect: number;
	/** How high the jumper's feet are over the posts' top. */
	readonly lift: number;
	/** How the jumper's squashed, from its feet: charging, stretched in the air, or standing. */
	readonly squash: Squash;
	/** The button is held: it charges. */
	readonly held: boolean;
	/** It jumped short of the next post or past it, and fell. */
	readonly fell: boolean;
	/** The post it stands on, by its index. */
	readonly on: number;
	/** The perfect landings in a row, the last one's included: its post glows while above 0. */
	readonly streak: number;
}

export function saltoLook(before: SaltoState, state: SaltoState, alpha: number): SaltoLook {
	// In the air: the jump this step has, or the one it just landed from, which a frame finishes,
	// unless that landing ended the run, which shows where it ended.
	const flight =
		state.air > 0 ? state : before.air > 0 && state.status === SALTO_PLAYING ? before : null;
	let x = state.x;
	let lift = 0;
	let squash: Squash = { x: 1, y: 1 };
	if (flight !== null) {
		const from = before.air > 0 ? before.air : state.airTicks;
		const flown = 1 - lerp(from, state.air, alpha) / state.airTicks;
		const far = across(Math.abs(flight.to - flight.x));
		const height = flight.to === flight.x ? HOP : LEAP + far * LEAP_PER;
		x = lerp(flight.x, flight.to, flown);
		lift = 4 * height * flown * (1 - flown);
		squash = STRETCH;
	} else if (state.held) {
		const charge = before.held ? lerp(before.charge, state.charge, alpha) : state.charge;
		const amount = Math.min(1, (charge * state.r) / SQUASH_REACH);
		squash = { x: lerp(1, CHARGED.x, amount), y: lerp(1, CHARGED.y, amount) };
	}
	return {
		platforms: platformsOn(state.lefts, state.widths, x, JUMPER_AT).map((platform) => ({
			...platform,
			mid: JUMPER_AT + across(saltoMid(state, platform.k) - x),
		})),
		perfect: across(2 * state.perfect),
		lift,
		squash,
		held: state.held,
		fell: state.status === SALTO_FELL,
		on: state.n,
		streak: state.streak,
	};
}

/**
 * An angle `alpha` of the way from `from` to `to`, both in millionths of a `turn`, the short way
 * round, from 0 to `turn`.
 */
function turnLerp(from: number, to: number, alpha: number, turn: number): number {
	let delta = (to - from) % turn;
	if (delta > turn / 2) delta -= turn;
	else if (delta < -turn / 2) delta += turn;
	return (((from + delta * alpha) % turn) + turn) % turn;
}

/** An angle in millionths of a `turn`, in degrees. */
const degreesOf = (angle: number, turn: number): number => (angle * 360) / turn;

/** The log's middle and its radius, and the star's feet on the ground under it, where it throws from. */
export const LOG = { x: 180, y: 80, r: 48 } as const;
export const THROWER_FEET = 276;

export interface Knife {
	/** Which, in the order they stuck: those the log came with first. */
	readonly k: number;
	/** Where on the square: in degrees clockwise round the log from under it, where knives are thrown. */
	readonly angle: number;
	/** The player threw it: not one the log came with. */
	readonly own: boolean;
}

export interface TroncoLook {
	/** How far the log has turned, in degrees clockwise, which its grain follows. */
	readonly turn: number;
	/** Which way it turns: 1 clockwise, -1 the other way. */
	readonly dir: 1 | -1;
	/** Every knife stuck in it. */
	readonly knives: readonly Knife[];
	/** The knife in the air: how far it has flown from the hand up to the log, from 0 to 1. */
	readonly flying: number | null;
	/**
	 * How far the next knife has come to the hand, from 0 to 1, where it's ready: 0 while one flies,
	 * and once the run is over.
	 */
	readonly hand: number;
	/** The knives left to throw, the one in the hand, in the air or bounced off included. */
	readonly left: number;
	/** Where the knife that bounced off arrived, as a knife's `angle`, or null. */
	readonly bounced: number | null;
}

export function troncoLook(before: TroncoState, state: TroncoState, alpha: number): TroncoLook {
	const { turn } = TRONCO;
	const rot = turnLerp(before.rot, state.rot, alpha, turn);
	let flying: number | null = null;
	if (state.flying > 0) {
		const from = before.flying > 0 ? before.flying : state.flyTicks;
		flying = 1 - lerp(from, state.flying, alpha) / state.flyTicks;
	}
	let hand = 0;
	if (state.status === TRONCO_PLAYING && state.flying === 0) {
		// A wait started over sends the knife back at once, never sliding it back.
		const wait = state.wait <= before.wait ? lerp(before.wait, state.wait, alpha) : state.wait;
		hand = 1 - wait / state.waitTicks;
	}
	return {
		turn: degreesOf(rot, turn),
		dir: state.dir < 0 ? -1 : 1,
		knives: state.stuck.map((angle, k) => ({
			k,
			angle: degreesOf((angle + rot) % turn, turn),
			own: k >= state.obstacles,
		})),
		flying,
		hand,
		left: state.knives - state.n,
		bounced: state.status === TRONCO_HIT ? degreesOf((state.last + state.rot) % turn, turn) : null,
	};
}

/**
 * The tower seen from the front and a little over it: its middle across, its radius, how deep its
 * rings' tops look, as ellipses half as deep as they are wide and less, a ring's height, its pole's
 * radius, and where the star's feet stay, at the front of the top ring, as the tower goes up past it.
 */
export const TOWER = { x: 180, r: 112, ry: 26, ring: 28, pole: 18, feet: 124 } as const;

/** An arc round the tower, from its start to its end, in radians from under the star the way it turns. */
export type Arc = readonly [from: number, to: number];

export interface Ring {
	/** Which, from the top of the tower. */
	readonly i: number;
	/**
	 * Its top and its bottom at the front, under the star: the one the star's feet are in is broken
	 * down to them.
	 */
	readonly top: number;
	readonly bottom: number;
	/** A black ring's black part and its gap: null on a coloured ring. */
	readonly black: Arc | null;
	readonly gap: Arc | null;
	/** The black ring to go through next, its gap under the star. */
	readonly open: boolean;
}

export interface BajarLook {
	/** The rings from the star's feet down to the square's foot. */
	readonly rings: readonly Ring[];
	/** Where every ring's slices meet, as the tower turns, as angles round it. */
	readonly seams: readonly number[];
	/** The ring the star's feet are in. */
	readonly at: number;
	/** How the star's squashed, from its feet: winding up, stretched as it smashes, or standing. */
	readonly squash: Squash;
	/** It smashes down: held, and wound up. */
	readonly smashing: boolean;
	/** It smashed into a black part. */
	readonly broke: boolean;
}

/** The slices each ring is cut into, whose seams show the tower turning. */
const SLICES = 8;
/** The star wound up the most. */
const WOUND = { x: 1.2, y: 0.7 } as const;

export function bajarLook(before: BajarState, state: BajarState, alpha: number): BajarLook {
	const { turn } = BAJAR;
	const broke = state.status === BAJAR_BROKE;
	// Broken, the tower stays turned as it was when the ball hit, the step before its last.
	const [from, to] = broke ? [state.tick - 1, state.tick - 1] : [before.tick, state.tick];
	const radians = (angle: number): number => (2 * Math.PI * angle) / turn;
	const depth = lerp(before.depth, state.depth, alpha);
	const at = Math.floor(depth / 1000);
	const rings: Ring[] = [];
	for (let i = at; ; i += 1) {
		const top = TOWER.feet + ((i * 1000 - depth) * TOWER.ring) / 1000;
		// Its top's sides are the highest of it.
		if (top - TOWER.ry >= 300) break;
		const k = bajarBlack(state, i);
		let black: Arc | null = null;
		let gap: Arc | null = null;
		if (k >= 0) {
			// Its gap starts `pos` back from under the star, and is `open` long; the rest is black.
			const pos = turnLerp(bajarPos(state, k, from), bajarPos(state, k, to), alpha, turn);
			gap = [radians(-pos), radians(state.open - pos)];
			black = [radians(state.open - pos), radians(turn - pos)];
		}
		rings.push({
			i,
			top: Math.max(top, TOWER.feet),
			bottom: top + TOWER.ring,
			black,
			gap,
			open: k >= 0 && k === state.n && bajarPos(state, k, to) < state.open,
		});
	}
	const turned = turnLerp(bajarTurn(state, from), bajarTurn(state, to), alpha, turn);
	const seams: number[] = [];
	for (let j = 0; j < SLICES; j += 1) seams.push(radians((j * turn) / SLICES + turned));
	const playing = state.status === BAJAR_PLAYING;
	const smashing = playing && state.held && state.lead === 0;
	let squash: Squash = smashing ? STRETCH : { x: 1, y: 1 };
	if (playing && state.held && state.lead > 0) {
		const lead = before.held ? before.lead : state.leadTicks;
		const amount = 1 - lerp(lead, state.lead, alpha) / state.leadTicks;
		squash = { x: lerp(1, WOUND.x, amount), y: lerp(1, WOUND.y, amount) };
	}
	return { rings, seams, at, squash, smashing, broke };
}

/**
 * The point at `angle` round the tower, `share` of the way out from its middle, on the top of a
 * ring whose front is at `front`: under the star is its front, and a quarter turn either way its
 * sides.
 */
export function roundTower(angle: number, front: number, share = 1): readonly [number, number] {
	return [
		TOWER.x + share * TOWER.r * Math.sin(angle),
		front - TOWER.ry + share * TOWER.ry * Math.cos(angle),
	];
}

/**
 * The front of a ring from `top` to `bottom`, where `arc` faces it, as a path: one piece, two
 * where its ends come round either side, or none where it's all behind.
 */
export function bandOf(top: number, bottom: number, [from, to]: Arc): string {
	const { r, ry } = TOWER;
	let path = '';
	// The arc, a turn back or on, where it faces the front: from a quarter turn left to one right.
	for (const shift of [-2 * Math.PI, 0, 2 * Math.PI]) {
		const left = Math.max(from + shift, -Math.PI / 2);
		const right = Math.min(to + shift, Math.PI / 2);
		if (left >= right) continue;
		const [x1, y1] = roundTower(left, top);
		const [x2, y2] = roundTower(right, top);
		const [, y3] = roundTower(right, bottom);
		const [, y4] = roundTower(left, bottom);
		path += `M${x1} ${y1}A${r} ${ry} 0 0 0 ${x2} ${y2}L${x2} ${y3}A${r} ${ry} 0 0 1 ${x1} ${y4}Z`;
	}
	return path;
}

/** The top of a ring whose front is at `front`, round its pole, where `arc` is, as a path. */
export function faceOf(front: number, [from, to]: Arc): string {
	const large = to - from > Math.PI ? 1 : 0;
	const share = TOWER.pole / TOWER.r;
	const [x1, y1] = roundTower(from, front);
	const [x2, y2] = roundTower(to, front);
	const [x3, y3] = roundTower(to, front, share);
	const [x4, y4] = roundTower(from, front, share);
	const { r, ry } = TOWER;
	return `M${x1} ${y1}A${r} ${ry} 0 ${large} 0 ${x2} ${y2}L${x3} ${y3}A${r * share} ${ry * share} 0 ${large} 1 ${x4} ${y4}Z`;
}
