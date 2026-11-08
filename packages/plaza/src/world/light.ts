// The dusk light: a lilac sky light over a warm ground, a low warm sun with the plaza's one shadow,
// and a pink haze in the distance.
import * as THREE from 'three';

/** The shadow map's side, in texels: one 1024² map is all the plaza draws shadows into. */
const SHADOW_MAP = 1024;

/**
 * The sky's light and the low sun, with no shadow: the plaza's, and a character's preview's, which
 * lights a character as the plaza does.
 */
export function duskLights(): {
	readonly sky: THREE.HemisphereLight;
	readonly sun: THREE.DirectionalLight;
} {
	const sky = new THREE.HemisphereLight('#D9CCFF', '#EBC2A6', 1.45);
	const sun = new THREE.DirectionalLight('#FFE1C2', 2.0);
	sun.position.set(-10, 18, 12);
	sun.target.position.set(0, 0, -1);
	return { sky, sun };
}

/** Lights the plaza, and returns the sun, whose shadow the quality turns off and on. */
export function buildLight(scene: THREE.Scene, root: THREE.Object3D): THREE.DirectionalLight {
	scene.fog = new THREE.Fog('#B4708C', 40, 95);
	const { sky, sun } = duskLights();
	root.add(sky);
	sun.castShadow = true;
	sun.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
	Object.assign(sun.shadow.camera, {
		left: -17,
		right: 17,
		top: 16,
		bottom: -16,
		near: 1,
		far: 70,
	});
	sun.shadow.bias = -0.0005;
	sun.shadow.normalBias = 0.03;
	root.add(sun, sun.target);
	return sun;
}
