// Hidden Word's balloon, tied to the table on a string.
import * as THREE from 'three';
import { INK } from '../kit/palette';
import { add, cyl, sph } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

/** The balloon's half widths and half height, in metres. */
const SIZE = { x: 0.2, y: 0.25, z: 0.2 } as const;

/** A balloon of `color`, its knot `high` metres over the string's foot, at the origin. */
export function buildBalloon({ materials }: SceneKit, color: string, high: number): THREE.Group {
	const g = new THREE.Group();
	const rubber = materials.toon(color);
	add(sph(1, 22, 16), rubber, 0, high + SIZE.y, 0, g, { s: [SIZE.x, SIZE.y, SIZE.z] });
	add(new THREE.ConeGeometry(0.035, 0.05, 8), rubber, 0, high + 0.01, 0, g);
	add(cyl(0.004, 0.004, high, 4), materials.toon(INK), 0, high / 2, 0, g, { cast: false });
	return g;
}
