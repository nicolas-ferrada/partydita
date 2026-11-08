// The close-up of one avatar at a table, for the end-of-round moment: the camera moved in on them
// from the strip's side of the table, framing them whole, their name over them included, in the
// upper part of the screen, so that what the page says over the moment's lower part covers none of
// them.
import { MathUtils } from 'three';
import type { Point } from '../shot';
import type { Table } from '../tables';
import type { View } from './director';

/** The vertical field of view, in degrees: no wider than the plaza's views, so nothing bends. */
const FOV = 30;
/** Above the ground, in degrees: from about their eyes' height, a little over the table. */
const EL = 10;
/** How far over where they stand the camera aims, in metres: about their middle, seated. */
const AIM = 0.7;
/**
 * The least the shot shows at their distance, in metres: as tall as an avatar with their name
 * over them and the ground under them, and as wide as one with their arms out.
 */
const TALL = 2.6;
const WIDE = 1.5;
/**
 * How far above the middle of the picture they show, in screen units (-1 to 1): their middle at
 * 65% of its height, leaving its lower third to the words over it.
 */
export const RAISE = 0.3;

/**
 * The close-up of whoever stands where `where` says, on the ground with how high they're lifted,
 * as `y`, looked at from the side `table`'s strip looks from. Read on every frame, so the camera
 * follows them as they move. Where nobody is, as when they go, it holds on where they were last,
 * and with nobody ever, on the table.
 */
export function closeUpView(table: Table, where: () => Point | null): View {
	let last: Point = { x: table.strip.target.x, y: 0, z: table.strip.target.z };
	const tan = Math.tan(MathUtils.degToRad(FOV) / 2);
	return (aspect) => {
		const at = where() ?? last;
		last = at;
		const tall = Math.max(TALL, WIDE / aspect);
		return {
			az: table.strip.az,
			el: EL,
			dist: tall / (2 * tan),
			fov: FOV,
			target: { x: at.x, y: at.y + AIM, z: at.z },
			shift: [0, RAISE],
		};
	};
}
