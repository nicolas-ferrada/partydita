// The plaza's trees: a round leafy tree, with fruit if given, and a palm.
import * as THREE from 'three';
import { add, cyl, sph, v3 } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

const LEAVES = '#3FAF6E';

export function buildTree({ materials }: SceneKit, size = 1, fruit?: string): THREE.Group {
	const { toon } = materials;
	const g = new THREE.Group();
	const green = toon(LEAVES);
	add(cyl(0.12, 0.16, 1.2, 10), toon('#8A5534'), 0, 0.6, 0, g);
	for (const [x, y, z, r] of [
		[0, 1.55, 0, 0.62],
		[-0.48, 1.25, 0.1, 0.46],
		[0.48, 1.25, -0.05, 0.48],
		[-0.18, 1.95, 0.05, 0.42],
		[0.25, 1.85, 0.12, 0.42],
	] as const) {
		add(new THREE.IcosahedronGeometry(r, 2), green, x, y, z, g);
	}
	if (fruit) {
		for (const [x, y, z] of [
			[-0.3, 1.45, 0.5],
			[0.2, 1.8, 0.45],
			[0.55, 1.15, 0.35],
			[-0.6, 1.05, 0.4],
			[0.1, 1.25, 0.6],
		] as const) {
			add(sph(0.07, 10, 8), toon(fruit), x, y, z, g);
		}
	}
	g.scale.setScalar(size);
	return g;
}

export function buildPalm({ materials }: SceneKit, size = 1): THREE.Group {
	const { toon } = materials;
	const g = new THREE.Group();
	const curve = new THREE.QuadraticBezierCurve3(v3(0, 0, 0), v3(0.1, 1.2, 0), v3(0.45, 2.3, 0.1));
	add(new THREE.TubeGeometry(curve, 16, 0.11, 8), toon('#A8643A'), 0, 0, 0, g);
	const leaf = new THREE.Shape();
	leaf.moveTo(0, 0);
	leaf.quadraticCurveTo(0.6, 0.22, 1.3, 0);
	leaf.quadraticCurveTo(0.6, -0.12, 0, 0);
	const leafGeometry = new THREE.ExtrudeGeometry(leaf, { depth: 0.02, bevelEnabled: false });
	const up = v3(0, 1, 0);
	for (let i = 0; i < 7; i++) {
		const frond = add(leafGeometry, toon(LEAVES), 0.45, 2.32, 0.1, g);
		frond.rotation.set(Math.PI / 2, 0, 0);
		frond.rotateOnWorldAxis(up, (i / 7) * Math.PI * 2);
		frond.rotateOnAxis(up, 0.45);
	}
	for (const [x, z] of [
		[0.36, 0.2],
		[0.55, 0.18],
		[0.46, -0.02],
	] as const) {
		add(sph(0.08, 10, 8), toon('#8A5534'), x, 2.2, z, g);
	}
	g.scale.setScalar(size);
	return g;
}
