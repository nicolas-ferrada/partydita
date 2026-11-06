// A street lamp `h` metres tall, with its bulb's glow and a warm point light.
import * as THREE from 'three';
import { glowQuad } from '../kit/glow';
import { thinLine } from '../kit/marks';
import { P } from '../kit/palette';
import { add, cyl, sph } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

export function buildLampPost({ materials, textures }: SceneKit, h = 2.1): THREE.Group {
	const g = new THREE.Group();
	const dark = materials.toon(P.dark);
	add(cyl(0.05, 0.06, h, 10), dark, 0, h / 2, 0, g);
	add(cyl(0.14, 0.16, 0.18, 12), dark, 0, 0.09, 0, g);
	add(new THREE.ConeGeometry(0.18, 0.18, 8), dark, 0, h + 0.36, 0, g);
	add(cyl(0.09, 0.12, 0.06, 8), dark, 0, h + 0.02, 0, g);
	add(sph(0.15, 16, 12), thinLine(materials.basic('#FFF1B8')), 0, h + 0.18, 0, g, { cast: false });
	const glow = glowQuad(
		textures.glow,
		{ color: '#FFD98A', width: 1.2, height: 1.2, opacity: 0.6 },
		g,
	);
	glow.position.y = h + 0.18;
	const light = new THREE.PointLight('#FFD18A', 2.5, 7, 2);
	light.position.y = h + 0.1;
	g.add(light);
	return g;
}
