// Three balloons tied to the stage, bobbing gently: one instanced mesh with its ink line, and their
// strings as one set of lines.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { instancedToon } from '../kit/instancedToon';
import { dynamic } from '../kit/marks';
import { INK, P } from '../kit/palette';
import { v3 } from '../kit/shapes';
import { STAGE } from '../layout';
import type { SceneKit } from '../sceneKit';

/** Each balloon: its offset from the knot on the stage (x, height, z) and its color. */
const BALLOONS = [
	[-0.35, 1.9, 0.1, P.pink],
	[0.05, 2.2, -0.1, P.yellow],
	[0.38, 1.85, 0.05, P.sky],
] as const;

const SIZE = v3(0.24, 0.29, 0.24);

/** A part of the balloon mesh, with white vertex colors and slot 0: its instance's color. */
function part(g: THREE.BufferGeometry): THREE.BufferGeometry {
	const out = new THREE.BufferGeometry();
	out.setAttribute('position', g.getAttribute('position'));
	out.setAttribute('normal', g.getAttribute('normal'));
	out.setIndex(g.index);
	const n = g.getAttribute('position').count;
	out.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
	out.setAttribute('aSlot', new THREE.BufferAttribute(new Float32Array(n), 1));
	return out;
}

export function buildBalloons(kit: SceneKit, parent: THREE.Object3D): void {
	const { materials, outline, retess, onFrame, reducedMotion } = kit;
	const tie = v3(STAGE.x0 + 0.05, STAGE.h, STAGE.zf - 0.05);
	const sphere = retess.geometry(new THREE.SphereGeometry(1, 22, 16), SIZE.y);
	// The knot in the balloon's unit space: below it, upside down, with the balloon's size undone.
	const knot = retess
		.geometry(new THREE.ConeGeometry(0.04, 0.06, 8))
		.clone()
		.applyMatrix4(
			new THREE.Matrix4().compose(
				v3(0, -1.05, 0),
				new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)),
				v3(1 / SIZE.x, 1 / SIZE.y, 1 / SIZE.z),
			),
		);
	const geometry = mergeGeometries([part(sphere.clone()), part(knot)]);
	if (!geometry) throw new Error('The plaza could not merge the balloons');
	const colors = new Float32Array(BALLOONS.length * 3);
	BALLOONS.forEach(([, , , color], i) => {
		const c = new THREE.Color(color);
		colors.set([c.r, c.g, c.b], i * 3);
	});
	for (const name of ['iCol0', 'iCol1', 'iCol2']) {
		geometry.setAttribute(name, new THREE.InstancedBufferAttribute(colors, 3));
	}
	const mesh = new THREE.InstancedMesh(
		geometry,
		instancedToon(materials.gradientMap),
		BALLOONS.length,
	);
	mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
	mesh.castShadow = mesh.receiveShadow = true;
	mesh.frustumCulled = false;
	// The ink line goes around the balloon only: the knot had none.
	const balloonsOnly = new THREE.InstancedMesh(sphere, mesh.material, BALLOONS.length);
	balloonsOnly.instanceMatrix = mesh.instanceMatrix;
	const hull = outline.hullForInstanced(balloonsOnly);
	parent.add(dynamic(mesh), dynamic(hull));

	const strings = new THREE.BufferGeometry();
	strings.setAttribute(
		'position',
		new THREE.BufferAttribute(new Float32Array(BALLOONS.length * 6), 3),
	);
	// White vertex colors and normals, so the strings draw with the unlit vertex-colored program.
	strings.setAttribute(
		'color',
		new THREE.BufferAttribute(new Float32Array(BALLOONS.length * 6).fill(1), 3),
	);
	strings.setAttribute(
		'normal',
		new THREE.BufferAttribute(new Float32Array(BALLOONS.length * 6), 3),
	);
	parent.add(
		dynamic(
			new THREE.LineSegments(
				strings,
				new THREE.MeshBasicMaterial({ color: INK, vertexColors: true, toneMapped: false }),
			),
		),
	);

	const rest = BALLOONS.map(([dx, h, dz]) => v3(tie.x + dx, tie.y + h, tie.z + dz));
	const matrix = new THREE.Matrix4();
	const turn = new THREE.Quaternion();
	const tilt = new THREE.Euler();
	const at = new THREE.Vector3();
	const ends = strings.getAttribute('position');
	const pose = (time: number | null): void => {
		rest.forEach((base, i) => {
			at.copy(base);
			tilt.set(0, 0, 0);
			if (time !== null) {
				at.y = base.y + Math.sin(time * 1.3 + i) * 0.05;
				tilt.z = Math.sin(time * 0.9 + i) * 0.08;
			}
			mesh.setMatrixAt(i, matrix.compose(at, turn.setFromEuler(tilt), SIZE));
			ends.setXYZ(i * 2, tie.x, tie.y, tie.z);
			ends.setXYZ(i * 2 + 1, at.x, at.y - 0.3, at.z);
		});
		mesh.instanceMatrix.needsUpdate = true;
		ends.needsUpdate = true;
	};
	pose(null);
	if (!reducedMotion) onFrame((_dt, time) => pose(time));
}
