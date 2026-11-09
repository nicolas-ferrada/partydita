// Where everything in the plaza stands, in metres: x to the right, z toward the camera, and the
// table where every game is played in the middle. The props' builders, the table's seats and the
// walkable ground all read it from here.
import { P } from './kit/palette';

export interface Spot {
	readonly x: number;
	readonly z: number;
}

/**
 * The table where every game is played, in the middle of the plaza: a crescent, its curve round
 * `centre`, on the camera's side of it, toward which its open side and its seats face. Its top runs
 * along the arc `radius` from there, `half` to each side of it, `sweep` degrees round to either side
 * of its middle, which is `middle` degrees round as a shot's azimuth counts them (0 toward +x, 90
 * toward +z): straight away from the camera. Its top is `top` high, and round at its ends.
 */
export const TABLE = {
	centre: { x: -1.4, z: 5.2 },
	radius: 6.0,
	half: 0.55,
	middle: 270,
	sweep: 42,
	top: 0.5,
} as const;

/** Where on the table's top something stands: how far round from its middle, and how far out. */
export interface OnTable {
	/** Degrees round from the table's middle, toward +x. */
	readonly round: number;
	/** Metres out from the middle of its top, toward its seats, or toward its open side if less. */
	readonly out: number;
}

/** The spot on the ground under `on`, on the table's top. */
export function onTable({ round, out }: OnTable): Spot {
	const angle = ((TABLE.middle + round) * Math.PI) / 180;
	const r = TABLE.radius + out;
	return { x: TABLE.centre.x + Math.cos(angle) * r, z: TABLE.centre.z + Math.sin(angle) * r };
}

/**
 * What stands on the table, a bit of each game, on the half of its top nearer its open side, so
 * that none of it stands before a face: the Impostor's mask and envelopes, Tutti Frutti's and Hidden
 * Word's letter tiles, laid flat, Trivia's buzzer, and 21's hand, deck and stacks of chips, with
 * how many each holds. Each turns as far as `turn` says, in radians, from the way the curve runs.
 */
export const ON_TABLE = {
	mask: { round: -27, out: -0.12 },
	envelopes: [
		{ round: -31, out: -0.1, turn: 0.3 },
		{ round: -23, out: -0.2, turn: -0.4 },
	],
	tiles: [
		{ round: -12, out: -0.14, turn: 0.15 },
		{ round: -7.5, out: -0.2, turn: -0.1 },
	],
	buzzer: { round: 4, out: -0.16 },
	cards: [
		{ round: 14, out: -0.18, turn: 0.35 },
		{ round: 16, out: -0.12, turn: 0.05 },
		{ round: 18, out: -0.17, turn: -0.3 },
	],
	deck: { round: 20.5, out: -0.05, turn: 0.1 },
	chips: [
		{ round: 24, out: -0.14, count: 4 },
		{ round: 26.5, out: -0.2, count: 2 },
		{ round: 28, out: -0.08, count: 5 },
	],
} as const;

/** A chip's radius, and how high each in a stack stands over the one under it, in metres. */
export const CHIP = { radius: 0.085, step: 0.034 } as const;

/** The fountain, beside the table rather than before it, south of the stage. */
export const FOUNTAIN: Spot = { x: 6.9, z: 3.1 };

/** The stage: its sides (x), its back and front (z), its deck's height and its middle. */
export const STAGE = { x0: 3.3, x1: 8.8, zb: -7.0, zf: -3.9, h: 0.55, cx: 6.05 } as const;

/**
 * The lawns, as their corners (x0, z0, x1, z1), the radius their corners are rounded to, and how
 * far they rise above the paving.
 */
export const LAWNS = [
	[-17, 9.1, -3.6, 18],
	[3.4, 9.1, 18, 18],
	[11.0, -8.6, 18, 8.3],
] as const;
export const LAWN_CORNER = 0.9;
export const LAWN_HEIGHT = 0.08;

/** A prop standing on the ground, and what tells it apart from others of its kind. */
export type Prop =
	| { readonly kind: 'bench' | 'lampPost' | 'mast'; readonly at: Spot }
	| {
			readonly kind: 'pot';
			readonly at: Spot;
			readonly plant: 'bush' | 'flowers' | 'cactus';
			readonly color?: string;
	  }
	| { readonly kind: 'tree'; readonly at: Spot; readonly size: number; readonly fruit?: string }
	| { readonly kind: 'palm'; readonly at: Spot; readonly size: number };

export const PROPS: readonly Prop[] = [
	// Along the houses at the back.
	{ kind: 'pot', at: { x: -3.0, z: -5.6 }, plant: 'flowers', color: P.pink },
	{ kind: 'pot', at: { x: -1.5, z: -5.6 }, plant: 'flowers', color: P.yellow },
	{ kind: 'pot', at: { x: -8.7, z: -5.7 }, plant: 'cactus', color: P.pink },
	{ kind: 'pot', at: { x: 2.95, z: -5.7 }, plant: 'bush' },
	// West of the table: a corner with a tree, a street lamp and a park bench, and a pot.
	{ kind: 'tree', at: { x: -8.3, z: -3.4 }, size: 1.0, fruit: P.pink },
	{ kind: 'lampPost', at: { x: -9.0, z: -0.9 } },
	{ kind: 'bench', at: { x: -8.4, z: 1.4 } },
	{ kind: 'pot', at: { x: -9.4, z: 3.4 }, plant: 'bush' },
	// South-west, on the ground the plaza grew by.
	{ kind: 'tree', at: { x: -7.6, z: 6.4 }, size: 1.05, fruit: P.orange },
	{ kind: 'pot', at: { x: -5.6, z: 7.6 }, plant: 'flowers', color: P.lilac },
	// East, round the fountain: a park bench, pots and a palm.
	{ kind: 'bench', at: { x: 10.0, z: 4.6 } },
	{ kind: 'pot', at: { x: 4.6, z: 6.6 }, plant: 'bush' },
	{ kind: 'pot', at: { x: 9.9, z: 0.3 }, plant: 'flowers', color: P.orange },
	{ kind: 'palm', at: { x: 7.4, z: 8.6 }, size: 1.15 },
	// Beyond the paving.
	{ kind: 'palm', at: { x: 9.7, z: -6.6 }, size: 1.0 },
	{ kind: 'tree', at: { x: 13.2, z: -3.6 }, size: 1.0 },
	{ kind: 'tree', at: { x: 13.0, z: 3.4 }, size: 1.1, fruit: P.pink },
	{ kind: 'tree', at: { x: -10.4, z: 9.5 }, size: 1.15, fruit: P.orange },
	{ kind: 'tree', at: { x: -12.6, z: 11.6 }, size: 0.95 },
	{ kind: 'palm', at: { x: 5.8, z: 11.7 }, size: 1.05 },
	{ kind: 'mast', at: { x: -8.6, z: 8.0 } },
	{ kind: 'mast', at: { x: 9.5, z: 7.6 } },
];
