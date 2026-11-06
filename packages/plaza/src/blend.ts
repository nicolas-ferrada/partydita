// Moving toward a goal without ever jumping: a value and its speed follow a critically damped
// spring, so a goal changed mid-way bends the motion from where it is, at the speed it has.

const TURN = Math.PI * 2;

/** The same angle, in [-π, π). */
export function wrapAngle(angle: number): number {
	return angle - TURN * Math.floor((angle + Math.PI) / TURN);
}

/** A value on its way to a goal. Only the goal is ever set: the value gets there by stepping. */
export interface Blend {
	value: number;
	/** How fast the value is moving, per second. */
	velocity: number;
	goal: number;
}

/** A blend at rest at `value`, with that as its goal. */
export const blendAt = (value: number): Blend => ({ value, velocity: 0, goal: value });

/**
 * Moves the error from the goal `dt` seconds along the spring's exact path, which needs no small
 * step to stay stable. Returns the new error and sets the new velocity.
 */
function spring(b: Blend, error: number, rate: number, dt: number): number {
	const fade = Math.exp(-rate * dt);
	const drive = b.velocity + rate * error;
	b.velocity = (b.velocity - rate * drive * dt) * fade;
	return (error + drive * dt) * fade;
}

/**
 * Steps a blend `dt` seconds toward its goal. The higher the `rate`, per second, the faster: from
 * rest, it covers 90% of the way in about 3.9 / rate seconds, and it never overshoots.
 */
export function stepBlend(b: Blend, rate: number, dt: number): void {
	b.value = b.goal + spring(b, b.value - b.goal, rate, dt);
}

/**
 * Steps an angle's blend the short way around to its goal. The value stays continuous, so it may
 * leave [-π, π): it is the same angle either way.
 */
export function stepAngle(b: Blend, rate: number, dt: number): void {
	const error = wrapAngle(b.value - b.goal);
	b.value += spring(b, error, rate, dt) - error;
}

/** The angle a thing at (x, z) faces to look at (tx, tz): 0 faces +z, toward the camera. */
export const facing = (x: number, z: number, tx: number, tz: number): number =>
	Math.atan2(tx - x, tz - z);
