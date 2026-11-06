// The five stage lights hanging from the truss, each with a colored lens.
import * as THREE from 'three';
import { tint } from '../kit/color';
import { noLine } from '../kit/marks';
import { INK, P } from '../kit/palette';
import { add, cyl, group } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

const LIGHTS = [
	[4.4, P.pink],
	[5.22, P.sky],
	[6.05, P.yellow],
	[6.88, P.mint],
	[7.7, P.lilac],
] as const;

export function buildStageLights({ materials }: SceneKit, parent: THREE.Object3D): void {
	for (const [x, color] of LIGHTS) {
		const can = group(x, 3.48, -6.6, parent);
		add(cyl(0.02, 0.02, 0.2, 6), materials.toon(INK), 0, 0.12, 0, can);
		add(cyl(0.13, 0.15, 0.28, 14), materials.toon(P.speaker), 0, -0.08, 0.02, can, { rx: 0.5 });
		add(
			new THREE.CircleGeometry(0.1, 18),
			noLine(materials.basic(tint(color, 0.2))),
			0,
			-0.2,
			0.1,
			can,
			{ rx: Math.PI / 2 + 0.5, cast: false },
		);
	}
}
