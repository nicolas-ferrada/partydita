// The tables players sit at: where each stands and the ground it takes up, its seats, and the
// strip's shot of it, all placed from the plaza's layout.
import type { Seat } from './avatars/crowd';
import { facing } from './blend';
import { IMPOSTOR, TRIVIA, TUTTI, TWENTY_ONE, type Spot } from './layout';
import type { Obstacle } from './nav/grid';
import { cameraPosition, type Point, type Shot } from './shot';

export type TableId = 'impostor' | 'tutti' | 'trivia' | 'twentyOne';

export interface Table {
	readonly id: TableId;
	readonly at: Spot;
	/** The ground it takes up, which nobody walks into. */
	readonly footprint: Obstacle;
	/**
	 * Where its players sit, all on the side the strip shows, facing its camera: the middle first,
	 * which the strip frames best, then outward. A seat may stand within the footprint, as on a
	 * bench: the last step of the walk there goes in.
	 */
	readonly seats: readonly Seat[];
	/** The strip's shot of it, framed for a strip of STRIP_ASPECT (camera/strip.ts). */
	readonly strip: Shot;
}

const DEG = Math.PI / 180;

/** The offsets of `count` places in a row from its middle, the middle ones first, then outward. */
function middleOut(count: number): number[] {
	const offsets = Array.from({ length: count }, (_, i) => i - (count - 1) / 2);
	return offsets.sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
}

/**
 * `count` seats `spacing` degrees apart around a table, on an oval `rx` by `rz` metres, centred on
 * `middle` degrees as a shot's azimuth counts them (0 toward +x, 90 toward +z), each facing the
 * table's middle.
 */
function arc(
	at: Spot,
	rx: number,
	rz: number,
	middle: number,
	spacing: number,
	count: number,
): Seat[] {
	return middleOut(count).map((offset) => {
		const angle = (middle + offset * spacing) * DEG;
		const x = at.x + Math.cos(angle) * rx;
		const z = at.z + Math.sin(angle) * rz;
		return { x, z, facing: facing(x, z, at.x, at.z), height: 0 };
	});
}

/**
 * `count` seats `spacing` metres apart along a bench `dz` metres before or behind a table's
 * middle, `height` high, each facing across the table.
 */
function bench(at: Spot, dz: number, spacing: number, count: number, height: number): Seat[] {
	// Toward +z from behind the table, toward -z from before it.
	const across = dz < 0 ? 0 : Math.PI;
	return middleOut(count).map((offset) => ({
		x: at.x + offset * spacing,
		z: at.z + dz,
		facing: across,
		height,
	}));
}

/**
 * The strip's framing of a table, from `az` degrees around `target` and `el` above it: low, long
 * and narrow.
 */
const stripShot = (az: number, target: Point, el = 16): Shot => ({
	az,
	el,
	dist: 8.4,
	fov: 11.6,
	target,
	shift: [0, -0.3],
});

export const TABLES: readonly Table[] = [
	{
		id: 'impostor',
		at: IMPOSTOR,
		footprint: { kind: 'circle', x: IMPOSTOR.x, z: IMPOSTOR.z, r: 1.0 },
		// Six around the far side, and the camera from the front right.
		seats: arc(IMPOSTOR, 1.75, 1.75, 199.5, 33, 6),
		strip: stripShot(20, { x: IMPOSTOR.x - 0.5, y: 0.8, z: IMPOSTOR.z }),
	},
	{
		id: 'tutti',
		at: TUTTI,
		footprint: { kind: 'rect', x: TUTTI.x, z: TUTTI.z, hx: 1.5, hz: 0.95 },
		// The picnic table's back bench, and the camera from the front, high enough to see over the
		// letter tiles standing on the table.
		seats: bench(TUTTI, -0.85, 0.9, 3, 0.3),
		strip: stripShot(90, { x: TUTTI.x, y: 0.8, z: TUTTI.z - 0.4 }, 26),
	},
	{
		id: 'trivia',
		at: TRIVIA,
		footprint: { kind: 'rect', x: TRIVIA.x, z: TRIVIA.z, hx: 0.65, hz: 0.4 },
		// Behind the podium, clear of its sign, and the camera from the front right.
		seats: arc(TRIVIA, 1.4, 1.4, 235, 40, 3),
		strip: stripShot(55, { x: TRIVIA.x - 0.3, y: 0.8, z: TRIVIA.z - 0.4 }),
	},
	{
		id: 'twentyOne',
		at: TWENTY_ONE,
		footprint: { kind: 'rect', x: TWENTY_ONE.x, z: TWENTY_ONE.z, hx: 1.35, hz: 0.85 },
		// Around the oval's far side, turned a little off the bench to its right, and the camera
		// from the front.
		seats: arc(TWENTY_ONE, 2.07, 1.57, 262, 27.5, 5),
		strip: stripShot(82, { x: TWENTY_ONE.x, y: 0.8, z: TWENTY_ONE.z - 0.4 }),
	},
];

/** The table of `id`. */
export function tableOf(id: TableId): Table {
	const table = TABLES.find((t) => t.id === id);
	if (!table) throw new Error(`No table ${id} in the plaza`);
	return table;
}

/**
 * The places of `table`'s seats as the strip's shot of it shows them, from its left to its right:
 * how far across the camera's view each one is, for how far ahead of it.
 */
export function seatsFromLeft(table: Table): number[] {
	const camera = cameraPosition(table.strip);
	const az = table.strip.az * DEG;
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
