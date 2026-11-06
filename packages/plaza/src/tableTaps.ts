// Taps on the tables: the table that the ray from the camera through a tap or a click meets first,
// which takes the tap before the ground does.
import * as THREE from 'three';
import type { Table, TableId } from './tables';
import type { TapTarget } from './walking';

/** How high a table's pick box reaches, in metres: over its top, what stands on it and its seats. */
const PICK_HEIGHT = 1.3;
/** How far past a table's footprint its pick box reaches, in metres, so a tap on its edge counts. */
const PICK_MARGIN = 0.15;

/** The box around a table that a tap picks it by. */
export interface PickBox {
	readonly id: TableId;
	readonly box: THREE.Box3;
}

export function pickBoxes(tables: readonly Table[]): PickBox[] {
	return tables.map(({ id, footprint: f }) => {
		const hx = (f.kind === 'circle' ? f.r : f.hx) + PICK_MARGIN;
		const hz = (f.kind === 'circle' ? f.r : f.hz) + PICK_MARGIN;
		const box = new THREE.Box3(
			new THREE.Vector3(f.x - hx, 0, f.z - hz),
			new THREE.Vector3(f.x + hx, PICK_HEIGHT, f.z + hz),
		);
		return { id, box };
	});
}

/** The table whose box `ray` meets first, or null when it meets none. */
export function pickTable(ray: THREE.Ray, boxes: readonly PickBox[]): TableId | null {
	const point = new THREE.Vector3();
	let picked: TableId | null = null;
	let nearest = Infinity;
	for (const { id, box } of boxes) {
		if (!ray.intersectBox(box, point)) continue;
		const d = point.distanceTo(ray.origin);
		if (d < nearest) {
			picked = id;
			nearest = d;
		}
	}
	return picked;
}

/**
 * The tables as a target for taps: a tap whose ray meets one calls `onTap` with it, and walks
 * nowhere.
 */
export function tableTarget(boxes: readonly PickBox[], onTap: (table: TableId) => void): TapTarget {
	return (raycaster) => {
		const table = pickTable(raycaster.ray, boxes);
		if (table) onTap(table);
		return table !== null;
	};
}
