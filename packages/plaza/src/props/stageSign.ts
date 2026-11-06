// The sign over the stage: a dark board with chasing bulbs, where the logo shows once it loads.
import * as THREE from 'three';
import { dynamic, noLine } from '../kit/marks';
import { INK } from '../kit/palette';
import { add, box, cyl, v3 } from '../kit/shapes';
import { STAGE } from '../layout';
import type { SceneKit } from '../sceneKit';
import { chasingBulbs } from './bulbs';

/** The logo's place on the sign: its texture, empty until the logo loads, and its material. */
export interface SignLogo {
	readonly texture: THREE.Texture;
	readonly material: THREE.MeshBasicMaterial;
}

/** The logo's drawing is 965×256. */
const LOGO_ASPECT = 256 / 965;

export function buildStageSign(kit: SceneKit, parent: THREE.Object3D): SignLogo {
	const { materials } = kit;
	add(box(3.55, 1.08, 0.14), materials.toon('#20144F'), STAGE.cx, 4.62, -6.78, parent);
	for (const sx of [-1, 1]) {
		add(cyl(0.035, 0.035, 0.3, 6), materials.toon(INK), STAGE.cx + sx * 0.9, 4.0, -6.78, parent);
	}
	// The map is set from the start, so the material's program is the same before and after.
	const texture = new THREE.Texture();
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 4;
	const material = noLine(
		new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, opacity: 0 }),
	);
	dynamic(
		add(
			new THREE.PlaneGeometry(2.9, 2.9 * LOGO_ASPECT),
			material,
			STAGE.cx + 0.02,
			4.6,
			-6.7,
			parent,
			{
				cast: false,
				receive: false,
			},
		),
	);
	const bulbs: THREE.Vector3[] = [];
	for (let i = 0; i < 16; i++) {
		const x = STAGE.cx - 1.6 + i * (3.2 / 15);
		bulbs.push(v3(x, 5.06, -6.7), v3(x, 4.18, -6.7));
	}
	chasingBulbs(kit, parent, bulbs, 0.04);
	return { texture, material };
}
