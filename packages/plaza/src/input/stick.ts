// A controller's left stick as a way on screen: read in the standard mapping, past its dead zone.
import { STILL, type ScreenDirection } from './screen';

/**
 * How far a stick tilts, from 0 to 1, before it walks: a stick at rest seldom reads exactly 0, and
 * a worn one drifts further.
 */
export const DEAD_ZONE = 0.2;

/** What this reads of a gamepad. A Gamepad is one. */
export interface PadAxes {
	readonly mapping: string;
	readonly axes: readonly number[];
}

// The left stick in the standard mapping, which the browser applies to the gamepads it recognizes:
// https://w3c.github.io/gamepad/#remapping. Its y axis grows downward.
const LEFT_X = 0;
const LEFT_Y = 1;

/**
 * A stick's tilt (x to the right, y up) past the dead zone, scaled so that walking starts from
 * nothing at its edge and reaches all the way at full tilt, and never further: a stick's square
 * gate reads past 1 at its corners.
 */
export function pastDeadZone(x: number, y: number, dead = DEAD_ZONE): ScreenDirection {
	const tilt = Math.hypot(x, y);
	if (!(tilt > dead)) return STILL;
	const scale = Math.min(1, (tilt - dead) / (1 - dead)) / tilt;
	return { x: x * scale, y: y * scale };
}

/**
 * The left stick tilted furthest among `pads`, or still when none is. One the browser doesn't
 * recognize has no mapping, so its axes could be anything, and it's left out.
 */
export function leftStick(pads: readonly PadAxes[]): ScreenDirection {
	let best = STILL;
	let furthest = 0;
	for (const pad of pads) {
		if (pad.mapping !== 'standard') continue;
		const way = pastDeadZone(pad.axes[LEFT_X] ?? 0, -(pad.axes[LEFT_Y] ?? 0));
		const tilt = Math.hypot(way.x, way.y);
		if (tilt > furthest) {
			best = way;
			furthest = tilt;
		}
	}
	return best;
}
