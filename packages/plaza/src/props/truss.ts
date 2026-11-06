// The stage's truss: two towers and a beam across, each a square lattice of thin rods.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { add, rod, v3 } from '../kit/shapes';
import { STAGE } from '../layout';
import type { SceneKit } from '../sceneKit';

/** A lattice of `size` metres square from `a` to `b`: four rails and zigzag braces between them. */
function lattice(a: THREE.Vector3, b: THREE.Vector3, size: number): THREE.BufferGeometry {
	const dir = new THREE.Vector3().subVectors(b, a);
	const length = dir.length();
	dir.normalize();
	const ref = Math.abs(dir.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0);
	const s1 = new THREE.Vector3()
		.crossVectors(dir, ref)
		.normalize()
		.multiplyScalar(size / 2);
	const s2 = new THREE.Vector3()
		.crossVectors(dir, s1)
		.normalize()
		.multiplyScalar(size / 2);
	const corners = [
		s1.clone().add(s2),
		s1.clone().sub(s2),
		s1.clone().negate().sub(s2),
		s1.clone().negate().add(s2),
	];
	// The 3 cm rods as squares: four sides is all the ink line lets show.
	const parts = corners.map((c) => rod(a.clone().add(c), b.clone().add(c), 0.03, 4));
	const n = Math.max(2, Math.round(length / size));
	for (let i = 0; i < n; i++) {
		const p0 = a.clone().addScaledVector(dir, (length * i) / n);
		const p1 = a.clone().addScaledVector(dir, (length * (i + 1)) / n);
		for (let k = 0; k < 4; k++) {
			const c0 = corners[k] ?? s1;
			const c1 = corners[(k + 1) % 4] ?? s1;
			parts.push(rod(p0.clone().add(i % 2 ? c0 : c1), p1.clone().add(i % 2 ? c1 : c0), 0.018, 4));
		}
	}
	const merged = mergeGeometries(parts);
	if (!merged) throw new Error('The plaza could not merge the truss');
	return merged;
}

export function buildTruss({ materials }: SceneKit, parent: THREE.Object3D): void {
	const metal = materials.toon('#D8D2F0');
	for (const x of [STAGE.x0 + 0.25, STAGE.x1 - 0.25]) {
		add(lattice(v3(x, STAGE.h, -6.75), v3(x, 3.95, -6.75), 0.34), metal, 0, 0, 0, parent);
	}
	add(
		lattice(v3(STAGE.x0 + 0.08, 3.78, -6.75), v3(STAGE.x1 - 0.08, 3.78, -6.75), 0.32),
		metal,
		0,
		0,
		0,
		parent,
	);
}
