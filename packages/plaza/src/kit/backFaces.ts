// The inside of an open prop, such as a lamp shade or a bowl, as a one-sided copy of its own.
import * as THREE from 'three';

/**
 * The geometry's back faces as front faces: the winding reversed and the normals flipped. An open
 * prop then draws both sides with a one-sided material, which shares its program with the rest,
 * instead of a double-sided one.
 */
export function backFaces(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
	// A plain BufferGeometry, not a SphereGeometry any more, so nothing rebuilds it from parameters.
	const g = new THREE.BufferGeometry();
	for (const name of ['position', 'normal', 'uv']) {
		const attribute = geometry.getAttribute(name);
		if (attribute) g.setAttribute(name, attribute.clone());
	}
	const count = geometry.getAttribute('position').count;
	const index = geometry.index
		? Array.from(geometry.index.array)
		: Array.from({ length: count }, (_, i) => i);
	for (let i = 0; i + 2 < index.length; i += 3) {
		const second = index[i + 1] ?? 0;
		index[i + 1] = index[i + 2] ?? 0;
		index[i + 2] = second;
	}
	g.setIndex(index);
	const normal = g.getAttribute('normal');
	for (let i = 0; i < normal.count; i++) {
		normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
	}
	return g;
}
