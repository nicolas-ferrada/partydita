// Trivia's bit on the table: its big red buzzer.
import * as THREE from 'three';
import { noLine } from '../kit/marks';
import { P } from '../kit/palette';
import { add, cyl, sph } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

/** The buzzer: a red dome on a dark base, 0.44 m across and 0.24 m high. */
export function buildBuzzer({ materials }: SceneKit): THREE.Group {
	const g = new THREE.Group();
	add(cyl(0.2, 0.22, 0.06, 24), materials.toon('#3A3355'), 0, 0.03, 0, g);
	add(
		new THREE.SphereGeometry(0.18, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
		materials.toon(P.red),
		0,
		0.05,
		0,
		g,
	);
	add(sph(0.035, 8, 6), noLine(materials.basic('#ffffff')), -0.07, 0.18, 0.08, g, {
		cast: false,
	});
	return g;
}
