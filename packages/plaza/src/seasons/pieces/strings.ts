// Where strings of lights run and their bulbs hang: a string slung between two points, sagging at
// its middle, and one wound round an upright, as a garland round a pole or a tree.

/** A point in the plaza, in metres. */
export interface At {
	readonly x: number;
	readonly y: number;
	readonly z: number;
}

/** A string of lights: the points its wire runs through, and where its bulbs hang. */
export interface LightString {
	readonly wire: readonly At[];
	readonly bulbs: readonly At[];
}

/** How many pieces a wire is drawn in. */
const WIRE_STEPS = 16;

/** The point `t` of the way from `a` to `b`, `sag` lower at the middle, as a slung string hangs. */
export function slungAt(a: At, b: At, sag: number, t: number): At {
	return {
		x: a.x + (b.x - a.x) * t,
		y: a.y + (b.y - a.y) * t - 4 * sag * t * (1 - t),
		z: a.z + (b.z - a.z) * t,
	};
}

/** How many bulbs fit `length` metres, about `spacing` apart: one at least. */
const bulbsFor = (length: number, spacing: number): number =>
	Math.max(1, Math.round(length / spacing));

/**
 * A string slung from `a` to `b`, sagging `sag` at its middle, a bulb about every `spacing` metres
 * between them, each a half step in from its neighbours, so that none sits on an end.
 */
export function slung(a: At, b: At, sag: number, spacing: number): LightString {
	const length = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
	const n = bulbsFor(length, spacing);
	return {
		wire: Array.from({ length: WIRE_STEPS + 1 }, (_, i) => slungAt(a, b, sag, i / WIRE_STEPS)),
		bulbs: Array.from({ length: n }, (_, i) => slungAt(a, b, sag, (i + 0.5) / n)),
	};
}

/** What a wound string winds round: its axis, from `low` to `high`, and its radius at each end. */
export interface Upright {
	readonly x: number;
	readonly z: number;
	readonly low: number;
	readonly high: number;
	/** The radius at its foot, and at its top. */
	readonly foot: number;
	readonly top: number;
}

/**
 * A string wound `turns` times round `upright`, from its foot to its top, starting `start` radians
 * round from +x, a bulb about every `spacing` metres along it.
 */
export function wound(upright: Upright, turns: number, spacing: number, start = 0): LightString {
	const { x, z, low, high, foot, top } = upright;
	const at = (t: number): At => {
		const r = foot + (top - foot) * t;
		const angle = start + t * turns * Math.PI * 2;
		return { x: x + Math.cos(angle) * r, y: low + (high - low) * t, z: z + Math.sin(angle) * r };
	};
	// Its length, near enough: round the middle radius, and up.
	const round = Math.PI * (foot + top) * turns;
	const length = Math.hypot(round, high - low);
	const n = bulbsFor(length, spacing);
	const steps = Math.max(WIRE_STEPS, Math.ceil(turns * 12));
	return {
		wire: Array.from({ length: steps + 1 }, (_, i) => at(i / steps)),
		bulbs: Array.from({ length: n }, (_, i) => at((i + 0.5) / n)),
	};
}
