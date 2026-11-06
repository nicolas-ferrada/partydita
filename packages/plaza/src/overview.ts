// The overview: the whole plaza seen from high above its front edge, refit to the screen's shape.
import { fit, shotFrom, type Shot } from './shot';

/** The overview as framed for a 16:10 screen. */
const OVERVIEW = shotFrom({ x: -2.6, y: 6.8, z: 9.2 }, { x: -1.0, y: 0.8, z: -4.0 }, 44);
const OVERVIEW_ASPECT = 1.6;

/** The widest the overview opens on a narrow screen, in degrees, before it steps back. */
const MAX_FOV = 70;

/** The overview for a screen of `aspect`, width over height. */
export function overviewShot(aspect: number): Shot {
	return fit(OVERVIEW, OVERVIEW_ASPECT, aspect, MAX_FOV);
}
