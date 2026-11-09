// Where each table's seats are, and where one stands by a table with no seat there, for the client
// with no 3D plaza to seat its player: the 2D plaza tells the room where its player sits from the
// same layout the 3D plaza seats them by, so the two never disagree. The client's entry loads it
// without the plaza, so nothing it imports may reach Three.js, nor anything heavy.
import { BODY_RADIUS } from './avatars/body';
import { createPlazaGrid } from './nav/walkable';
import { distanceTo, REACH } from './reach';
import { tableOf, type TableId } from './tables';
import type { Place } from './walk';

/** The places of `table`'s seats, by their place among its seats: the best framed first. */
export function seatPlaces(table: TableId): readonly Place[] {
	return tableOf(table).seats.map(({ x, z }) => ({ x, z }));
}

// Each table's, worked out once: the grid is built only for it.
const standing = new Map<TableId, Place>();

/** How finely the places by a table are tried, and how far from its middle at most, in metres. */
const STEP = 0.05;
const FURTHEST = 5;

/**
 * Where one stands by `table` with no seat there, past its seats or at a full table: the walkable
 * place nearest its middle, within reach of it, that the plaza's paths reach, and behind all its
 * seats or beside them all as its strip sees them, so that they never stand among those seated nor
 * before them. Every plaza, 3D or 2D, puts them there, so every screen agrees.
 */
export function standPlace(table: TableId): Place {
	let place = standing.get(table);
	if (!place) {
		const { at, seats, strip, footprint } = tableOf(table);
		const grid = createPlazaGrid();
		// On the ground, how far toward the strip's camera, and how far across its view, from the
		// table's middle.
		const az = (strip.az * Math.PI) / 180;
		const toward = ({ x, z }: Place) => (x - at.x) * Math.cos(az) + (z - at.z) * Math.sin(az);
		const across = ({ x, z }: Place) => (z - at.z) * Math.cos(az) - (x - at.x) * Math.sin(az);
		const behind = Math.min(...seats.map(toward)) - BODY_RADIUS;
		const left = Math.min(...seats.map(across)) - 2 * BODY_RADIUS;
		const right = Math.max(...seats.map(across)) + 2 * BODY_RADIUS;
		const { x0, x1, z0, z1 } = grid.bounds;
		const anywhere = grid.nearestFree((x0 + x1) / 2, (z0 + z1) / 2);
		const tries: Place[] = [];
		for (let dx = -FURTHEST; dx <= FURTHEST; dx += STEP)
			for (let dz = -FURTHEST; dz <= FURTHEST; dz += STEP)
				tries.push({ x: at.x + dx, z: at.z + dz });
		tries.sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z));
		place =
			tries.find(
				(p) =>
					grid.isFree(p.x, p.z) &&
					distanceTo(footprint, p.x, p.z) < REACH &&
					(toward(p) <= behind || across(p) <= left || across(p) >= right) &&
					grid.findPath(anywhere, p).length > 0,
			) ?? grid.nearestFree(at.x, at.z);
		standing.set(table, place);
	}
	return place;
}
