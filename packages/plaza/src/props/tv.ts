// ¡Cambio!'s bit on the table: an old TV set, as its card draws it, and a remote with one button.
import * as THREE from 'three';
import { noLine } from '../kit/marks';
import { INK, P } from '../kit/palette';
import { add, box, cyl, rod, sph, v3 } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

/** The set's cream, its card's. */
const CREAM = '#FFF1D6';

/** The set's body: its width, height and depth, and how high its feet raise it, in metres. */
const SET = { wide: 0.34, high: 0.25, deep: 0.2, feet: 0.04 } as const;

/**
 * An old TV set on its feet, its screen toward +z, a little left, two knobs at its right and its
 * antennas up: 0.34 m wide and about 0.45 m high.
 */
export function buildTv({ materials }: SceneKit): THREE.Group {
	const g = new THREE.Group();
	const cream = materials.toon(CREAM);
	const ink = materials.toon(INK);
	const middle = SET.feet + SET.high / 2;
	add(box(SET.wide, SET.high, SET.deep), cream, 0, middle, 0, g);
	// The screen, just proud of the front.
	add(box(0.22, 0.18, 0.012), materials.toon(P.sky), -0.04, middle, SET.deep / 2, g);
	for (const y of [0.04, -0.04])
		add(cyl(0.02, 0.02, 0.016, 12), materials.toon(P.orange), 0.12, middle + y, SET.deep / 2, g, {
			rx: Math.PI / 2,
		});
	for (const side of [-1, 1] as const) {
		// A foot under each side, splayed out.
		add(rod(v3(side * 0.11, SET.feet, 0), v3(side * 0.14, 0, 0), 0.008, 6), ink, 0, 0, 0, g);
		// An antenna from the top's middle, out to its side, its ball at its tip.
		const tip = v3(side * 0.12, SET.feet + SET.high + 0.15, -0.02);
		add(rod(v3(0, SET.feet + SET.high, -0.02), tip, 0.006, 6), ink, 0, 0, 0, g);
		add(sph(0.018, 10, 8), materials.toon(P.yellow), tip.x, tip.y, tip.z, g);
	}
	// A glint on the screen, as its card's.
	add(
		sph(0.014, 8, 6),
		noLine(materials.basic('#ffffff')),
		-0.11,
		middle + 0.05,
		SET.deep / 2 + 0.008,
		g,
		{
			cast: false,
		},
	);
	return g;
}

/** A remote, lying on its back, 0.06 by 0.17 m, its one red button near its top end, toward -z. */
export function buildRemote({ materials }: SceneKit): THREE.Group {
	const g = new THREE.Group();
	add(box(0.06, 0.022, 0.17), materials.toon(P.speaker), 0, 0.011, 0, g);
	add(cyl(0.017, 0.017, 0.012, 14), materials.toon(P.red), 0, 0.026, -0.04, g);
	return g;
}
