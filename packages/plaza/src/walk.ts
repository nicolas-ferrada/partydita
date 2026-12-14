// Where someone is in the plaza and what they're doing there, as the plaza's own types: the word a
// room passes on about one of its members, and what the plaza tells of the local player. Places
// are in the plaza's metres, x to the right and z toward the plaza view's camera, and headings in
// degrees, 0 toward +x and 90 toward +z, as a shot's azimuth counts them.
import { facing as facingToward } from './blend';
import type { TableId } from './tables';

export interface Place {
	readonly x: number;
	readonly z: number;
}

/** A seat at a table: the table, and the seat's place among the table's seats, from 0. */
export interface SeatRef {
	readonly table: TableId;
	readonly seat: number;
}

/**
 * Where someone is, `at`, and what they're doing from there:
 * - `standing` still, facing the heading `facing`, or as they faced when it's left out;
 * - `walking` to `to`, along the plaza's paths, as a tap sends them;
 * - `steered` toward `heading`, as the keys or a stick steer them, going on at walking pace until
 *   the next word;
 * - `sitting` at `seat`, or on their way there.
 */
export type Walk =
	| { readonly kind: 'standing'; readonly at: Place; readonly facing?: number }
	| { readonly kind: 'walking'; readonly at: Place; readonly to: Place }
	| { readonly kind: 'steered'; readonly at: Place; readonly heading: number }
	| { readonly kind: 'sitting'; readonly at: Place; readonly seat: SeatRef };

/** The heading of a direction (x, z) on the ground, in degrees from 0 up to 360. */
export function headingOf(x: number, z: number): number {
	const degrees = (Math.atan2(z, x) * 180) / Math.PI;
	return degrees < 0 ? degrees + 360 : degrees;
}

/** The direction a heading points along on the ground, one metre long. */
export function headingWay(heading: number): Place {
	const radians = (heading * Math.PI) / 180;
	return { x: Math.cos(radians), z: Math.sin(radians) };
}

/**
 * The heading an avatar faces along, from the way the crowd has it face: in radians, where 0 faces
 * +z (`blend.ts`'s `facing`).
 */
export function headingOfFacing(facing: number): number {
	return headingOf(Math.sin(facing), Math.cos(facing));
}

/** The way the crowd has an avatar face, in its radians, to face along `heading`. */
export function facingOfHeading(heading: number): number {
	const way = headingWay(heading);
	return facingToward(0, 0, way.x, way.z);
}
