// The avatar's body as numbers: the outline its round body is turned from, and its size in the
// plaza, which both its meshes and the choice of their detail read.

/** The body's outline, as (radius, height) pairs from its bottom to its top, in its own units. */
export const BODY_PROFILE: readonly (readonly [number, number])[] = [
	[0, 0.03],
	[0.15, 0.035],
	[0.25, 0.08],
	[0.302, 0.19],
	[0.312, 0.31],
	[0.295, 0.44],
	[0.25, 0.56],
	[0.175, 0.65],
	[0.085, 0.7],
	[0, 0.712],
];

/** How much bigger an avatar stands in the plaza than its own units. */
export const SCALE = 1.3;

/** The body's widest radius in the plaza, in metres. */
export const BODY_RADIUS = Math.max(...BODY_PROFILE.map(([r]) => r)) * SCALE;
