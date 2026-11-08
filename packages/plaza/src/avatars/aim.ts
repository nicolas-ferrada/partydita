// How an avatar points at a spot: its body turns part of the way there, so its face stays to the
// camera, and the arm on that side, raised, swings forward the rest of the way.
import { facing, wrapAngle } from '../blend';
import type { Point } from '../nav/grid';

/** The share of the way to its target the body turns, and the most it turns, in radians. */
const TURN_SHARE = 0.4;
const MOST_TURN = 0.5;
/**
 * The least a pointing arm swings forward from straight out, in radians. Further to the side, an arm
 * pointing at a neighbour at a table would sink into them, unseen, and further back it would go
 * through the body: it points ahead of them instead.
 */
const LEAST_REACH = 0.6;

export interface Aim {
	/** Which way the body faces, in radians. */
	readonly facing: number;
	/** The arm that points, by its index in a pose's `arms`: the one on the target's side. */
	readonly arm: 0 | 1;
	/**
	 * How far that arm, raised straight out, swings forward, in radians: a quarter turn points
	 * straight ahead, and none points out to the side.
	 */
	readonly reach: number;
}

/** How an avatar at `from` that faces `base` points at `to`. */
export function aimAt(from: Point, base: number, to: Point): Aim {
	const off = wrapAngle(facing(from.x, from.z, to.x, to.z) - base);
	const turn = Math.max(-MOST_TURN, Math.min(MOST_TURN, off * TURN_SHARE));
	// Where the target is from the turned body: to its +x side for a positive angle, the second arm.
	const beyond = off - turn;
	return {
		facing: base + turn,
		arm: beyond >= 0 ? 1 : 0,
		reach: Math.max(LEAST_REACH, Math.PI / 2 - Math.abs(beyond)),
	};
}
