// Which table the player stands next to: the nearest one whose edge is within reach.
import type { Obstacle } from './nav/grid';
import type { Table, TableId } from './tables';

/**
 * How far from a table's edge, in metres, a player still stands next to it: as far as its seats,
 * its back row's included, and a step past them, where one with no seat there stands.
 */
export const REACH = 2.2;

/** How far (x, z) stands from the ground `o` covers: 0 on it. */
export function distanceTo(o: Obstacle, x: number, z: number): number {
	if (o.kind === 'circle') return Math.max(0, Math.hypot(x - o.x, z - o.z) - o.r);
	const dx = Math.max(0, Math.abs(x - o.x) - o.hx);
	const dz = Math.max(0, Math.abs(z - o.z) - o.hz);
	return Math.hypot(dx, dz);
}

/** The table that someone at (x, z) stands next to, the nearest if several, or null. */
export function tableNear(tables: readonly Table[], x: number, z: number): TableId | null {
	let near: TableId | null = null;
	let nearest = REACH;
	for (const table of tables) {
		const d = distanceTo(table.footprint, x, z);
		if (d <= nearest) {
			near = table.id;
			nearest = d;
		}
	}
	return near;
}
