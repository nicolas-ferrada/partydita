// A wooden park bench, `w` metres wide.
import * as THREE from 'three';
import { P } from '../kit/palette';
import { add, box } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

export function buildBench({ materials }: SceneKit, w = 1.2): THREE.Group {
	const g = new THREE.Group();
	const wood = materials.toon(P.wood);
	const leg = materials.toon(P.dark);
	for (const z of [-0.08, 0.06]) add(box(w, 0.05, 0.13), wood, 0, 0.36, z, g);
	for (const y of [0.55, 0.7]) add(box(w, 0.1, 0.04), wood, 0, y, -0.2, g, { rx: -0.12 });
	for (const sx of [-1, 1]) {
		add(box(0.06, 0.36, 0.06), leg, sx * (w / 2 - 0.12), 0.18, 0.06, g);
		add(box(0.06, 0.75, 0.06), leg, sx * (w / 2 - 0.12), 0.37, -0.16, g);
	}
	return g;
}
