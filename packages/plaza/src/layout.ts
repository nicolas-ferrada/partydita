// Where the plaza's fountain, game tables and stage stand, in metres: x to the right, z toward the
// camera, and the fountain near the middle.

export interface Spot {
	readonly x: number;
	readonly z: number;
}

export const FOUNTAIN: Spot = { x: -1.6, z: -0.2 };
export const IMPOSTOR: Spot = { x: -5.6, z: -3.0 };
export const TUTTI: Spot = { x: -5.6, z: 3.0 };
export const TRIVIA: Spot = { x: 1.9, z: -3.3 };
export const TWENTY_ONE: Spot = { x: 2.1, z: 2.8 };

/** The stage: its sides (x), its back and front (z), its deck's height and its middle. */
export const STAGE = { x0: 3.3, x1: 8.8, zb: -7.0, zf: -3.9, h: 0.55, cx: 6.05 } as const;

/** The Impostor's lamp post: at this angle around its table, in degrees, and this far from it. */
export const IMPOSTOR_POST = { deg: 200, r: 2.45 } as const;
