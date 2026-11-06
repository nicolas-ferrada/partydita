// A tall mast `h` metres high, standing at the plaza's front corners.
import * as THREE from 'three';
import { P } from '../kit/palette';
import { add, cyl, sph } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

export function buildMast({ materials }: SceneKit, h = 4.2): THREE.Group {
	const g = new THREE.Group();
	const dark = materials.toon(P.dark);
	add(cyl(0.07, 0.09, h, 10), dark, 0, h / 2, 0, g);
	add(sph(0.11, 12, 8), dark, 0, h, 0, g);
	add(cyl(0.16, 0.18, 0.2, 12), dark, 0, 0.1, 0, g);
	return g;
}
