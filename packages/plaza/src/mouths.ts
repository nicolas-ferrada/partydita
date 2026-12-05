// Where someone's mouth shows on the picture, for the test build's filming of the plaza: its middle,
// how wide it shows face on and how far its line is turned there, and how squarely their face looks
// at the camera, so that a video made from the film can draw a mouth that talks over theirs.
import { Matrix4, Vector3, type Camera } from 'three';
import { SCALE } from './avatars/body';
import { MOUTH_CORNERS, type FacePoint } from './camera/closeUp';
import { screenSpot, type ScreenSpot } from './labels';

/** Where someone's mouth shows on the picture, as `data-mouths` says it on the canvas. */
export interface MouthSpot {
	/** Their id in the room, the player's included. */
	readonly id: string;
	/** Where the middle of their mouth shows, in CSS pixels from the picture's top left corner. */
	readonly x: number;
	readonly y: number;
	/**
	 * How wide it shows, in CSS pixels, as if their face looked at the camera: it grows as they come
	 * closer, whichever way they look.
	 */
	readonly width: number;
	/** How far the line from its left corner to its right is turned on the picture, in radians, clockwise. */
	readonly turn: number;
	/** How squarely their face looks at the camera: 1 straight at it, 0 side on, under 0 away from it. */
	readonly facing: number;
}

/** The corners of the mouth in the body's own units, where its frame (bodyFrame.ts) puts them. */
const inBody = ([x, y, z]: FacePoint): Vector3 => new Vector3(x, y, z).divideScalar(SCALE);
const LEFT = inBody(MOUTH_CORNERS[0]);
const RIGHT = inBody(MOUTH_CORNERS[1]);
const FORWARD = new Vector3(0, 0, 1);

// Made once: each call writes them over.
const left = new Vector3();
const right = new Vector3();
const middle = new Vector3();
const forward = new Vector3();
const eye = new Vector3();
const across = new Vector3();
const point = new Vector3();
const spots: [ScreenSpot, ScreenSpot, ScreenSpot, ScreenSpot] = [
	{ x: 0, y: 0 },
	{ x: 0, y: 0 },
	{ x: 0, y: 0 },
	{ x: 0, y: 0 },
];

/**
 * Where the mouth of `id`, whose body `body` places (bodyFrame.ts), shows on a picture `width` ×
 * `height` CSS pixels, as `camera` sees it, its matrices as it last drew: none where it's behind the
 * camera.
 */
export function mouthSpot(
	id: string,
	body: Matrix4,
	camera: Camera,
	width: number,
	height: number,
): MouthSpot | null {
	left.copy(LEFT).applyMatrix4(body);
	right.copy(RIGHT).applyMatrix4(body);
	middle.copy(left).add(right).multiplyScalar(0.5);
	forward.copy(FORWARD).transformDirection(body);
	eye.setFromMatrixPosition(camera.matrixWorld);
	const facing = forward.dot(eye.sub(middle).normalize());
	// Face on: as wide across the picture as the mouth is across its face.
	across.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
	across.multiplyScalar(left.distanceTo(right)).add(middle);
	const [at, side, from, to] = spots;
	const shown =
		screenSpot(camera, point.copy(middle), width, height, at) &&
		screenSpot(camera, across, width, height, side) &&
		screenSpot(camera, left, width, height, from) &&
		screenSpot(camera, right, width, height, to);
	if (!shown) return null;
	// From whichever corner shows further left, as they might look away.
	const [start, end] = from.x <= to.x ? [from, to] : [to, from];
	return {
		id,
		x: at.x,
		y: at.y,
		width: Math.hypot(side.x - at.x, side.y - at.y),
		turn: Math.atan2(end.y - start.y, end.x - start.x),
		facing,
	};
}
