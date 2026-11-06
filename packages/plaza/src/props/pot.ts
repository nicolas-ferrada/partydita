// A terracotta flower pot, with a bush, flowers or a cactus.
import * as THREE from 'three';
import { shade } from '../kit/color';
import { P } from '../kit/palette';
import { add, cyl, sph } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

export type PotPlant = 'bush' | 'flowers' | 'cactus';

export function buildPot(
	{ materials }: SceneKit,
	plant: PotPlant,
	color: string = P.pink,
): THREE.Group {
	const { toon } = materials;
	const g = new THREE.Group();
	add(cyl(0.2, 0.15, 0.32), toon(P.terra), 0, 0.16, 0, g);
	add(cyl(0.23, 0.23, 0.07), toon(shade(P.terra, 0.1)), 0, 0.33, 0, g);
	const green = toon('#3FAF6E');
	if (plant === 'cactus') {
		add(new THREE.CapsuleGeometry(0.09, 0.4, 4, 10), green, 0, 0.62, 0, g);
		add(new THREE.CapsuleGeometry(0.05, 0.14, 4, 8), green, -0.15, 0.62, 0, g, { rz: 0.3 });
		add(new THREE.CapsuleGeometry(0.05, 0.12, 4, 8), green, 0.14, 0.56, 0, g, { rz: -0.3 });
		add(sph(0.06, 10, 8), toon(color), 0, 0.9, 0, g);
		return g;
	}
	for (const [x, y, z, r] of [
		[0, 0.58, 0, 0.22],
		[-0.15, 0.48, 0.05, 0.15],
		[0.15, 0.48, 0.03, 0.15],
	] as const) {
		add(sph(r, 16, 12), green, x, y, z, g);
	}
	if (plant === 'flowers') {
		for (const [x, y, z, i] of [
			[-0.08, 0.72, 0.12, 0],
			[0.1, 0.66, 0.15, 1],
			[-0.18, 0.55, 0.15, 2],
			[0.18, 0.52, 0.12, 3],
			[0.02, 0.6, 0.2, 4],
		] as const) {
			add(sph(0.05, 10, 8), toon(i % 2 ? color : P.yellow), x, y, z, g);
		}
	}
	return g;
}
