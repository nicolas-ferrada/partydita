// The strip: a table framed for the low, wide view above a game, refit to the strip's shape.
import type { Seat } from '../avatars/crowd';
import { cameraPosition, fit } from '../shot';
import type { Table } from '../tables';
import type { View } from './director';

/** The tables' strip shots are framed for a strip this shape: 1440 by 260 pixels, a PC's. */
export const STRIP_ASPECT = 1440 / 260;

/** The widest a strip's shot opens on a narrower strip, in degrees, before it steps back. */
const MAX_FOV = 30;

/** The strip's view of `table`. */
export const stripView =
	(table: Table): View =>
	(aspect) =>
		fit(table.strip, STRIP_ASPECT, aspect, MAX_FOV);

/**
 * The places of `table`'s seats as the strip's shot of it shows them, from its left to its right:
 * how far across the camera's view each one is, for how far ahead of it.
 */
export function seatsFromLeft(table: Table): number[] {
	const camera = cameraPosition(table.strip);
	const az = (table.strip.az * Math.PI) / 180;
	// On the ground, the camera looks back along its azimuth, and its right is a quarter turn off.
	const ahead = { x: -Math.cos(az), z: -Math.sin(az) };
	const right = { x: Math.sin(az), z: -Math.cos(az) };
	const across = ({ x, z }: Seat): number => {
		const dx = x - camera.x;
		const dz = z - camera.z;
		return (dx * right.x + dz * right.z) / (dx * ahead.x + dz * ahead.z);
	};
	return table.seats
		.map((seat, place) => ({ place, across: across(seat) }))
		.sort((a, b) => a.across - b.across)
		.map(({ place }) => place);
}
