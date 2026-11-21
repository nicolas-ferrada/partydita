// What draws the pieces the piñata's break sends out (motion.ts), its candy and confetti, and the
// confetti of one of Partydita's team coming in, which is the piñata's: each kind one instanced mesh of
// the plaza's instanced toon, its corners painted in one color or in one of its instance's, and each
// piece placed on it as it falls, hidden once it's done.
import * as THREE from 'three';
import { dynamic } from '../kit/marks';
import { isOut, pieceSize, type Piece } from './motion';

/** A geometry with every corner in one color, or in the instance's color of `slot`. */
export function painted(
	geometry: THREE.BufferGeometry,
	color: string | null,
	slot = -1,
): THREE.BufferGeometry {
	geometry.deleteAttribute('uv');
	const n = geometry.getAttribute('position').count;
	const c = new THREE.Color(color ?? '#ffffff');
	const colors = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
	geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
	geometry.setAttribute('aSlot', new THREE.BufferAttribute(new Float32Array(n).fill(slot), 1));
	return geometry;
}

/** Each instance's three colors (`iCol0`–`iCol2`), the instanced toon's slots. */
export function instanceColors(
	geometry: THREE.BufferGeometry,
	colors: readonly (readonly string[])[],
): void {
	for (let slot = 0; slot < 3; slot++) {
		const values = new Float32Array(colors.length * 3);
		colors.forEach((own, i) => {
			const c = new THREE.Color(own[slot] ?? own[0] ?? '#ffffff');
			values.set([c.r, c.g, c.b], i * 3);
		});
		geometry.setAttribute(`iCol${slot}`, new THREE.InstancedBufferAttribute(values, 3));
	}
}

/** One instanced mesh of `count`, drawn with the plaza's instanced toon, as everything it moves. */
export function instanced(
	geometry: THREE.BufferGeometry,
	material: THREE.Material,
	count: number,
): THREE.InstancedMesh {
	const mesh = new THREE.InstancedMesh(geometry, material, count);
	mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
	// As the balloons, so that the same programs draw them.
	mesh.castShadow = mesh.receiveShadow = true;
	mesh.frustumCulled = false;
	return dynamic(mesh);
}

/** An instance's matrix that draws nothing. */
export const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

// Made once, rather than on each frame pieces fall.
const at = new THREE.Vector3();
const turn = new THREE.Quaternion();
const axis = new THREE.Vector3();
const size = new THREE.Vector3();
const matrix = new THREE.Matrix4();

/**
 * Places each piece of `pool` that's out on its instance of `mesh`, as it is now, hides the rest,
 * and shows `mesh` only while any is out.
 */
export function placePieces(mesh: THREE.InstancedMesh, pool: readonly Piece[]): void {
	let any = false;
	pool.forEach((piece, i) => {
		if (!isOut(piece)) {
			mesh.setMatrixAt(i, HIDDEN);
			return;
		}
		any = true;
		turn.setFromAxisAngle(axis.set(piece.ax, piece.ay, piece.az), piece.turn);
		const s = pieceSize(piece);
		mesh.setMatrixAt(i, matrix.compose(at.set(piece.x, piece.y, piece.z), turn, size.set(s, s, s)));
	});
	mesh.instanceMatrix.needsUpdate = true;
	mesh.visible = any;
}

/** A flake of confetti, in the instance's first color. */
export const flakeGeometry = (): THREE.BufferGeometry =>
	painted(new THREE.BoxGeometry(0.12, 0.008, 0.075), null, 0);
