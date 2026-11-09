// The overview: the whole plaza seen from high above its front edge. The plaza view's camera looks
// from its angle, and rests on it.
import { shotFrom } from './shot';

/** The overview as framed for a screen of OVERVIEW_ASPECT. */
export const OVERVIEW = shotFrom({ x: -2.6, y: 6.8, z: 10.0 }, { x: -1.0, y: 0.8, z: -3.2 }, 44);

/** The screen shape the overview is framed for, width over height: 16:10. */
export const OVERVIEW_ASPECT = 1.6;
