// Which of the avatars' two sets of parts to draw: the near set's rounder ones for a close framing,
// or the far set's lighter ones once avatars are small on screen. It is picked by how big the
// closest avatar looks, when the framing changes and never in between.
import { BODY_RADIUS } from './body';

export type Detail = 'near' | 'far';

/**
 * Under this many pixels of body radius, the far set's facets stay within half a pixel of a true
 * circle, which the ink line hides.
 */
const FAR_BELOW_PX = 42;

/**
 * The detail for avatars whose closest one stands `distance` metres from a camera with a vertical
 * field of view of `fov` degrees, on a canvas `height` CSS pixels tall.
 */
export function detailFor(distance: number, fov: number, height: number): Detail {
	const pixelsPerMetre = height / (2 * distance * Math.tan((fov * Math.PI) / 360));
	return BODY_RADIUS * pixelsPerMetre < FAR_BELOW_PX ? 'far' : 'near';
}
