// Taps on the tables: the table whose top, or what stands on it, the ray from the camera through a
// tap or a click meets first, which takes the tap before the ground does. It hugs them, as their
// props draw them, so that a tap on the ground the camera sees behind or beside a table walks there.
import * as THREE from 'three';
import type { Table, TableId } from './tables';
import type { TapTarget } from './walking';

/** How far past what stands at a table its pick reaches, in metres, so a tap on its edge counts. */
const PICK_MARGIN = 0.04;

/** A box a tap picks a table by: one of its blockers, in the blocker's own turned frame. */
export interface PickBox {
	readonly id: TableId;
	readonly box: THREE.Box3;
	/** From the plaza's frame to the box's own, where it isn't turned. */
	readonly toBox: THREE.Matrix4;
}

/** The boxes a tap picks `tables` by: what stands at each, its top and what stands on it. */
export function pickBoxes(tables: readonly Table[]): PickBox[] {
	return tables.flatMap(({ id, blockers }) =>
		blockers.map(({ x, z, hx, hz, high, turn = 0 }) => ({
			id,
			box: new THREE.Box3(
				new THREE.Vector3(-hx - PICK_MARGIN, 0, -hz - PICK_MARGIN),
				new THREE.Vector3(hx + PICK_MARGIN, high + PICK_MARGIN, hz + PICK_MARGIN),
			),
			toBox: new THREE.Matrix4()
				.makeRotationY(-turn)
				.multiply(new THREE.Matrix4().makeTranslation(-x, 0, -z)),
		})),
	);
}

/** The table whose box `ray` meets first, or null when it meets none. */
export function pickTable(ray: THREE.Ray, boxes: readonly PickBox[]): TableId | null {
	const local = new THREE.Ray();
	const point = new THREE.Vector3();
	let picked: TableId | null = null;
	let nearest = Infinity;
	for (const { id, box, toBox } of boxes) {
		// Turning and moving keep distances, so how far along it meets the box is the same.
		local.copy(ray).applyMatrix4(toBox);
		if (!local.intersectBox(box, point)) continue;
		const d = point.distanceTo(local.origin);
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
