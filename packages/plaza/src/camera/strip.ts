// The strip: a table framed for the view beside a game, refit to the strip's shape. Along the top
// of the screen, it's low, long and narrow; along a side, it's tall, and frames the table's seats
// across its width, from a little higher, so that the seats further back show over those in front.
import { MathUtils } from 'three';
import type { Seat } from '../avatars/crowd';
import { cameraPosition, fit, type Shot } from '../shot';
import type { Table } from '../tables';
import type { View } from './director';

/** The shape of the strip the client lays out: wide along the top, or tall along a side. */
export type StripShape = 'wide' | 'tall';

/** The tables' strip shots are framed for a strip this shape: 1440 by 260 pixels, a PC's. */
export const STRIP_ASPECT = 1440 / 260;

/** The widest a strip's shot opens on a narrower strip, in degrees, before it steps back. */
const MAX_FOV = 30;

/** The tall shot's field of view, in degrees: no wider than the strip's, so nothing bends. */
const TALL_FOV = MAX_FOV;

/**
 * How far above and below where it aims the tall shot shows at least, in metres: those seated in
 * front with the ground under them, and those further back with their names over them. On a strip
 * too wide for its seats to fill its width, as a window resized short and wide, this keeps them in.
 */
const TALL_HALF_HEIGHT = 1.5;

/**
 * How much higher the tall shot looks from than the table's strip, in degrees: a tall strip has
 * height to spare, and from higher, the seats further back show over those in front, and over
 * what stands on the table.
 */
const TALL_LIFT = 8;

/**
 * How far past the outermost seats the tall shot shows, to each side, in metres: half an avatar
 * with an arm out to point, and room for the name over it.
 */
const TALL_MARGIN = 0.8;

/** How high the tall shot aims, in metres: about the middle of a seated avatar and its name. */
const TALL_AIM = 0.9;

/** The strip's view of `table`. */
export const stripView =
	(table: Table): View =>
	(aspect) =>
		fit(table.strip, STRIP_ASPECT, aspect, MAX_FOV);

/**
 * The tall strip's view of `table`, from the side its strip looks from, a little higher: aimed at
 * the middle of its seats, and as far back as keeps them all across the strip's width, and those
 * seated there whole in its height.
 */
export function tallView(table: Table): View {
	const az = MathUtils.degToRad(table.strip.az);
	// The camera's axes on the ground: across its view to the right, and toward it.
	const right = { x: Math.sin(az), z: -Math.cos(az) };
	const toward = { x: Math.cos(az), z: Math.sin(az) };
	const across = table.seats.map(({ x, z }) => x * right.x + z * right.z);
	const depth = table.seats.map(({ x, z }) => x * toward.x + z * toward.z);
	const middle = (values: readonly number[]): number =>
		(Math.min(...values) + Math.max(...values)) / 2;
	const a = middle(across);
	const d = middle(depth);
	const el = table.strip.el + TALL_LIFT;
	const tanHalf = Math.tan(MathUtils.degToRad(TALL_FOV) / 2);
	// Each seat, how far to the side it needs the view to reach, and how much nearer the camera it
	// is than where the camera aims, along the camera's view: the seats nearer show bigger.
	const reaches = table.seats.map((_, i) => ({
		side: Math.abs((across[i] ?? a) - a) + TALL_MARGIN,
		nearer: ((depth[i] ?? d) - d) * Math.cos(MathUtils.degToRad(el)),
	}));
	const shot: Shot = {
		az: table.strip.az,
		el,
		dist: 0,
		fov: TALL_FOV,
		target: { x: a * right.x + d * toward.x, y: TALL_AIM, z: a * right.z + d * toward.z },
		shift: [0, 0],
	};
	return (aspect) => ({
		...shot,
		dist: Math.max(
			TALL_HALF_HEIGHT / tanHalf,
			...reaches.map(({ side, nearer }) => side / (tanHalf * aspect) + nearer),
		),
	});
}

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
