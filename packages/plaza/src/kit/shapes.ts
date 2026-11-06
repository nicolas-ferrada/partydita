// The small builders every prop uses: a mesh placed in its parent, a group, and the basic solids.
import * as THREE from 'three';

/** How a mesh is placed: its shadows, its rotation and its scale. */
export interface Placement {
	/** Casts a shadow; on by default. */
	readonly cast?: boolean;
	/** Receives shadows; on by default. */
	readonly receive?: boolean;
	readonly rx?: number;
	readonly ry?: number;
	readonly rz?: number;
	readonly s?: number | readonly [number, number, number];
}

/** A mesh at (x, y, z) in `parent`. */
export function add(
	geometry: THREE.BufferGeometry,
	material: THREE.Material | THREE.Material[],
	x: number,
	y: number,
	z: number,
	parent: THREE.Object3D,
	placement: Placement = {},
): THREE.Mesh {
	const mesh = new THREE.Mesh(geometry, material);
	mesh.position.set(x, y, z);
	mesh.castShadow = placement.cast !== false;
	mesh.receiveShadow = placement.receive !== false;
	if (placement.rx) mesh.rotation.x = placement.rx;
	if (placement.ry) mesh.rotation.y = placement.ry;
	if (placement.rz) mesh.rotation.z = placement.rz;
	const { s } = placement;
	if (typeof s === 'number') mesh.scale.setScalar(s);
	else if (s) mesh.scale.set(s[0], s[1], s[2]);
	parent.add(mesh);
	return mesh;
}

/** A group at (x, y, z), turned `ry` around the vertical, in `parent` when there is one. */
export function group(x = 0, y = 0, z = 0, parent?: THREE.Object3D, ry = 0): THREE.Group {
	const g = new THREE.Group();
	g.position.set(x, y, z);
	g.rotation.y = ry;
	parent?.add(g);
	return g;
}

/** Puts an object on the ground at (x, z), keeping its height. */
export function placed<T extends THREE.Object3D>(
	parent: THREE.Object3D,
	object: T,
	x: number,
	z: number,
	ry = 0,
): T {
	object.position.set(x, object.position.y, z);
	object.rotation.y = ry;
	parent.add(object);
	return object;
}

export const box = (w: number, h: number, d: number): THREE.BoxGeometry =>
	new THREE.BoxGeometry(w, h, d);

export const cyl = (
	radiusTop: number,
	radiusBottom: number,
	height: number,
	segments = 24,
): THREE.CylinderGeometry =>
	new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments, 1);

export const sph = (
	radius: number,
	widthSegments = 22,
	heightSegments = 16,
): THREE.SphereGeometry => new THREE.SphereGeometry(radius, widthSegments, heightSegments);

export const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** A rod of radius `r` from `a` to `b`. */
export function rod(
	a: THREE.Vector3,
	b: THREE.Vector3,
	r: number,
	segments: number,
): THREE.BufferGeometry {
	const d = new THREE.Vector3().subVectors(b, a);
	const length = d.length();
	const g = new THREE.CylinderGeometry(r, r, length, segments, 1);
	g.translate(0, length / 2, 0);
	g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize()));
	g.translate(a.x, a.y, a.z);
	return g;
}

/** A path command in a 2D drawing's units, with y down: M and L take a point, Q two and C three. */
export type PathCommand = readonly [op: 'M' | 'L' | 'Q' | 'C', ...coordinates: number[]];

/**
 * A shape from a 2D drawing's path, scaled by `k` and with y up, and with elliptic holes given as
 * [cx, cy, rx, ry] in the drawing's units.
 */
export function shapeFromPath(
	commands: readonly PathCommand[],
	k: number,
	holes: readonly (readonly [number, number, number, number])[] = [],
): THREE.Shape {
	const shape = new THREE.Shape();
	for (const [op, ...coordinates] of commands) {
		const q = coordinates.map((value, i) => (i % 2 ? -value : value) * k);
		const at = (i: number): number => q[i] ?? 0;
		if (op === 'M') shape.moveTo(at(0), at(1));
		else if (op === 'L') shape.lineTo(at(0), at(1));
		else if (op === 'C') shape.bezierCurveTo(at(0), at(1), at(2), at(3), at(4), at(5));
		else shape.quadraticCurveTo(at(0), at(1), at(2), at(3));
	}
	for (const [cx, cy, rx, ry] of holes) {
		const hole = new THREE.Path();
		hole.absellipse(cx * k, -cy * k, rx * k, ry * k, 0, Math.PI * 2, true);
		shape.holes.push(hole);
	}
	return shape;
}
