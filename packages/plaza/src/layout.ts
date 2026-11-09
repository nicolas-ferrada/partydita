// Where everything in the plaza stands, in metres: x to the right, z toward the camera, and the
// fountain near the middle. The props' builders and the walkable ground both read it from here.
import { P } from './kit/palette';

export interface Spot {
	readonly x: number;
	readonly z: number;
}

export const FOUNTAIN: Spot = { x: -1.6, z: -0.2 };
// The tables, round the fountain, each far enough from it that its back row's benches leave the
// walk around the basin open.
export const IMPOSTOR: Spot = { x: -5.6, z: -3.0 };
export const TUTTI: Spot = { x: -6.5, z: 3.4 };
export const TRIVIA: Spot = { x: 0.9, z: -3.2 };
export const TWENTY_ONE: Spot = { x: 3.3, z: 3.1 };

/** What stands on Tutti Frutti's picnic: the letter tiles A and Ñ, the fruit bowl and the melon. */
export const TUTTI_A: Spot = { x: TUTTI.x - 0.95, z: TUTTI.z - 0.04 };
export const TUTTI_N: Spot = { x: TUTTI.x - 0.38, z: TUTTI.z - 0.1 };
export const TUTTI_BOWL: Spot = { x: TUTTI.x + 0.35, z: TUTTI.z + 0.02 };
export const TUTTI_MELON: Spot = { x: TUTTI.x + 0.98, z: TUTTI.z + 0.12 };

/** Tutti Frutti's hourglass, beside its picnic, and the big letter tile leaning before it. */
export const TUTTI_HOURGLASS: Spot = { x: TUTTI.x + 3.1, z: TUTTI.z + 0.9 };
export const TUTTI_TILE: Spot = { x: TUTTI.x - 0.6, z: TUTTI.z + 1.35 };

/** The big red button on Trivia's podium. */
export const TRIVIA_BUTTON: Spot = { x: TRIVIA.x + 0.26, z: TRIVIA.z + 0.04 };

/** The stacks of chips on 21's table: where each stands, and how many chips it holds. */
export const TWENTY_ONE_CHIPS: readonly { readonly at: Spot; readonly count: number }[] = [
	{ at: { x: TWENTY_ONE.x, z: TWENTY_ONE.z - 0.05 }, count: 5 },
	{ at: { x: TWENTY_ONE.x + 0.25, z: TWENTY_ONE.z + 0.08 }, count: 4 },
	{ at: { x: TWENTY_ONE.x - 0.1, z: TWENTY_ONE.z + 0.25 }, count: 3 },
	{ at: { x: TWENTY_ONE.x + 0.55, z: TWENTY_ONE.z - 0.05 }, count: 6 },
	{ at: { x: TWENTY_ONE.x + 0.35, z: TWENTY_ONE.z + 0.3 }, count: 2 },
];

/** A chip's radius, and how high each in a stack stands over the one under it, in metres. */
export const CHIP = { radius: 0.085, step: 0.034 } as const;

/** Trivia's neon question-mark sign, behind its back row, by the stage. */
export const TRIVIA_SIGN: Spot = { x: TRIVIA.x + 1.5, z: TRIVIA.z - 2.6 };

/** The stage: its sides (x), its back and front (z), its deck's height and its middle. */
export const STAGE = { x0: 3.3, x1: 8.8, zb: -7.0, zf: -3.9, h: 0.55, cx: 6.05 } as const;

/** The Impostor's lamp post: at this angle around its table, in degrees, and this far from it. */
export const IMPOSTOR_POST = { deg: 200, r: 2.0 } as const;

/**
 * The lawns, as their corners (x0, z0, x1, z1), the radius their corners are rounded to, and how
 * far they rise above the paving.
 */
export const LAWNS = [
	[-17, 7.1, -3.6, 16],
	[3.4, 7.1, 18, 16],
	[11.0, -8.6, 18, 6.3],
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
	{ kind: 'bench', at: { x: -8.4, z: 0.5 } },
	{ kind: 'bench', at: { x: 10.0, z: 3.8 } },
	{ kind: 'lampPost', at: { x: -8.9, z: -0.1 } },
	{ kind: 'pot', at: { x: -3.0, z: -5.6 }, plant: 'flowers', color: P.pink },
	{ kind: 'pot', at: { x: -1.5, z: -5.6 }, plant: 'flowers', color: P.yellow },
	{ kind: 'pot', at: { x: -8.7, z: -5.7 }, plant: 'cactus', color: P.pink },
	{ kind: 'pot', at: { x: 2.95, z: -5.7 }, plant: 'bush' },
	{ kind: 'tree', at: { x: -10.4, z: 7.5 }, size: 1.15, fruit: P.orange },
	{ kind: 'palm', at: { x: 7.2, z: 6.5 }, size: 1.15 },
	{ kind: 'palm', at: { x: 9.7, z: -6.6 }, size: 1.0 },
	{ kind: 'tree', at: { x: 13.2, z: -3.6 }, size: 1.0 },
	{ kind: 'tree', at: { x: 13.0, z: 3.4 }, size: 1.1, fruit: P.pink },
	{ kind: 'tree', at: { x: -12.6, z: 9.6 }, size: 0.95 },
	{ kind: 'palm', at: { x: 5.8, z: 9.7 }, size: 1.05 },
	{ kind: 'mast', at: { x: -8.6, z: 6.0 } },
	{ kind: 'mast', at: { x: 9.5, z: 5.6 } },
];
