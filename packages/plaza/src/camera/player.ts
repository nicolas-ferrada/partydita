// The camera in close on the player in the plaza, as while they change their character: moved
// straight in on them from the plaza view's angle, framing them whole in the part of the screen that
// what covers its top, its foot and its right leaves, as a computer's panel at the right; and who
// stands before them, between them and the camera, whom it would show over them, or big before them.
import { MathUtils } from 'three';
import { BODY_RADIUS } from '../avatars/body';
import { facing } from '../blend';
import { OVERVIEW } from '../overview';
import type { Point } from '../shot';
import type { View } from './director';
import { coversOf, sideOf, type Spot } from './frame';

/** The vertical field of view, in degrees: the table's close-up's, so nothing bends. */
const FOV = 30;

/**
 * How far before them, toward the camera, someone stands from where they're in its way, in metres:
 * about a body's width, so that whoever stands beside them isn't.
 */
export const BEFORE = 0.5;

/**
 * How far over their feet the camera aims, in metres: the middle of an avatar from its feet to the
 * crown of the tallest hat anyone wears, a top hat, about 1.27 m up.
 */
export const AIM = 0.6;

/**
 * The least the part nothing covers shows at their distance, in metres: tall, an avatar in a top
 * hat with room over and under it; wide, one with its arms out.
 */
export const TALL = 3;
export const WIDE = 1.5;

/**
 * The shares of the screen that something covers: of its height at its top and at its foot, and of
 * its width at its right.
 */
export interface PlayerCovers {
	readonly top: number;
	readonly bottom: number;
	readonly right: number;
}

/** Toward the camera on the ground, from the player: it looks from the plaza view's side. */
const TOWARD = {
	x: Math.cos(MathUtils.degToRad(OVERVIEW.az)),
	z: Math.sin(MathUtils.degToRad(OVERVIEW.az)),
};

/** The way the player faces, as the crowd turns them (0 faces +z), to look at the camera. */
export const TO_CAMERA = facing(0, 0, TOWARD.x, TOWARD.z);

/**
 * How far across the camera's line to the player someone stands from where they cover them, in
 * metres: two bodies' width, theirs and the player's. Whoever stands nearer the camera but further
 * to a side, as a friend the player gestures to, covers nothing of them.
 */
export const ACROSS = 2 * BODY_RADIUS;

/**
 * Whether whoever stands at `other` stands before the player at `at`, as the camera at `eye`, in
 * close on them, sees them: more than BEFORE nearer it, and either in its way, within ACROSS of its
 * line to the player, or more than halfway to it, where they'd show bigger than the player.
 */
export function standsBefore(at: Spot, other: Spot, eye: Spot): boolean {
	const toEye = { x: eye.x - at.x, z: eye.z - at.z };
	const far = Math.hypot(toEye.x, toEye.z);
	if (far === 0) return false;
	const dx = other.x - at.x;
	const dz = other.z - at.z;
	const ahead = (dx * toEye.x + dz * toEye.z) / far;
	if (ahead <= BEFORE) return false;
	const across = Math.abs(dx * toEye.z - dz * toEye.x) / far;
	return across < ACROSS || ahead > far / 2;
}

const tanHalf = (degrees: number): number => Math.tan(MathUtils.degToRad(degrees) / 2);

/**
 * The close-up of the player where `where` says, on the ground with how high they stand, as `y`, on
 * a screen whose shares `covers` says something covers: from the plaza view's angle (OVERVIEW),
 * at a 30° field of view, as near as shows the part nothing covers at least TALL by WIDE
 * around them, with their middle in that part's middle. Both are read on every frame, so the camera
 * follows them, and what covers the screen, as either changes. Covers of more than 60% of the
 * screen's height together, or of its width, count as 60%, as for the plaza view (coversOf, sideOf).
 */
export function playerView(where: () => Point, covers: () => PlayerCovers): View {
	return (aspect) => {
		const at = where();
		const covered = covers();
		const { top, bottom } = coversOf(covered.top, covered.bottom);
		const right = sideOf(covered.right);
		// The part nothing covers, as shares of the screen's height and width.
		const tall = 1 - top - bottom;
		const wide = 1 - right;
		return {
			az: OVERVIEW.az,
			el: OVERVIEW.el,
			dist: Math.max(TALL / tall, WIDE / (aspect * wide)) / (2 * tanHalf(FOV)),
			fov: FOV,
			target: { x: at.x, y: at.y + AIM, z: at.z },
			// The middle of the part nothing covers, in screen units, where the target shows.
			shift: [-right, bottom - top],
		};
	};
}
