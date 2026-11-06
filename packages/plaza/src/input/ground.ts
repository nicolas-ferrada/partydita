// From a way on screen to a way on the ground, as the camera looks: up the screen is away from it.
import type { ScreenDirection } from './screen';

/** A way on the ground, along x and z. */
export interface GroundDirection {
	readonly x: number;
	readonly z: number;
}

/**
 * The way on the ground that `screen` points, for a camera looking along `forward`, of any length
 * and tilt: up the screen goes where it looks, and right goes to its right. It keeps the screen
 * way's length, and it's still when the camera looks straight down, with no way ahead to go by.
 */
export function groundDirection(
	screen: ScreenDirection,
	forward: { readonly x: number; readonly z: number },
): GroundDirection {
	const length = Math.hypot(forward.x, forward.z);
	if (!(length > 1e-6)) return { x: 0, z: 0 };
	const ax = forward.x / length;
	const az = forward.z / length;
	// To the right of looking along (ax, az), with y up, is (-az, ax).
	return { x: screen.x * -az + screen.y * ax, z: screen.x * ax + screen.y * az };
}
