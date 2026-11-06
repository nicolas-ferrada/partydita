// Rows of light bulbs: still ones, which the merge folds into the unlit draw, and a chasing row,
// one mesh whose colors step four times a second.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dynamic, noLine } from '../kit/marks';
import { add, sph } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

export const BULB = '#FFE6A8';

/** A still row: plain unlit spheres. */
export function bulbRow(
	{ materials, retess }: SceneKit,
	parent: THREE.Object3D,
	points: readonly THREE.Vector3[],
	r: number,
	color = BULB,
): void {
	const geometry = retess.geometry(sph(r, 10, 8));
	const material = noLine(materials.basic(color));
	const g = new THREE.Group();
	for (const p of points) add(geometry, material, p.x, p.y, p.z, g, { cast: false });
	parent.add(g);
}

/** Bulbs lit two in three, the lit ones moving along the row; with less motion, all lit and still. */
export function chasingBulbs(
	{ retess, onFrame, reducedMotion }: SceneKit,
	parent: THREE.Object3D,
	points: readonly THREE.Vector3[],
	r: number,
	color = BULB,
): void {
	const geometry = retess.geometry(sph(r, 10, 8));
	const perBulb = geometry.getAttribute('position').count;
	const merged = mergeGeometries(points.map((p) => geometry.clone().translate(p.x, p.y, p.z)));
	if (!merged) throw new Error('The plaza could not merge a row of bulbs');
	const colors = new Float32Array(perBulb * points.length * 3);
	const attribute = new THREE.BufferAttribute(colors, 3);
	merged.setAttribute('color', attribute);
	const lit = new THREE.Color(color);
	const dim = lit.clone().multiplyScalar(0.55);
	const paint = (phase: number | null): void => {
		for (let i = 0; i < points.length; i++) {
			const c = phase === null || (Math.floor(i / 2) + phase) % 3 === 0 ? lit : dim;
			for (let v = 0; v < perBulb; v++) colors.set([c.r, c.g, c.b], (i * perBulb + v) * 3);
		}
		attribute.needsUpdate = true;
	};
	// Every bulb lit until the first step.
	paint(null);
	const material = noLine(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
	dynamic(add(merged, material, 0, 0, 0, parent, { cast: false, receive: false }));
	if (reducedMotion) return;
	let last = -1;
	onFrame((_dt, time) => {
		const phase = Math.floor(time * 4);
		if (phase === last) return;
		last = phase;
		paint(phase);
	});
}
