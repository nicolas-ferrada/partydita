// Taps on the tables: the ray from the camera through a tap or a click on the canvas, and the
// table it meets first.
import * as THREE from 'three';
import type { Table, TableId } from './tables';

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
 * Calls `onTap` with the table under each tap or click on `canvas`, as `camera` sees it then.
 * Returns the function that stops listening.
 */
export function listenForTableTaps(
	canvas: HTMLCanvasElement,
	camera: THREE.Camera,
	boxes: readonly PickBox[],
	onTap: (table: TableId) => void,
): () => void {
	const raycaster = new THREE.Raycaster();
	const pointer = new THREE.Vector2();
	// A click comes from a mouse and from a tap alike, and never from a drag.
	const onClick = (event: MouseEvent): void => {
		const rect = canvas.getBoundingClientRect();
		if (rect.width === 0 || rect.height === 0) return;
		pointer.set(
			((event.clientX - rect.left) / rect.width) * 2 - 1,
			1 - ((event.clientY - rect.top) / rect.height) * 2,
		);
		raycaster.setFromCamera(pointer, camera);
		const table = pickTable(raycaster.ray, boxes);
		if (table) onTap(table);
	};
	canvas.addEventListener('click', onClick);
	return () => canvas.removeEventListener('click', onClick);
}
