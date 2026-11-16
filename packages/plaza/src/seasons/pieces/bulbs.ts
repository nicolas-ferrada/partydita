// Strings of lights as the plaza draws them: a thin dark wire, a small bulb at each of the string's
// bulbs in its colors in turn, and a soft glow round each, twinkling unless the player asked for less
// motion.
import * as THREE from 'three';
import { glowPoints } from '../../kit/glow';
import { noLine } from '../../kit/marks';
import { INK } from '../../kit/palette';
import { add, sph } from '../../kit/shapes';
import type { SceneKit } from '../../sceneKit';
import type { LightString } from './strings';

export interface BulbLook {
	/** A bulb's radius, in metres. */
	readonly radius: number;
	/** How wide its glow is, in metres. */
	readonly glow: number;
}

/** How bright a glow gets at its dimmest, as a share of its brightest, when it twinkles. */
const DIMMEST = 0.35;

/** Draws `strings` into `parent`, their bulbs in `colors` in turn along each. */
export function drawStrings(
	{ materials, textures, onFrame, reducedMotion }: SceneKit,
	parent: THREE.Object3D,
	strings: readonly LightString[],
	colors: readonly string[],
	{ radius, glow }: BulbLook,
): void {
	const wire = noLine(materials.plainToon(INK));
	const bulbs = strings.flatMap((string) => string.bulbs);
	const lit = bulbs.map((_, i) => new THREE.Color(colors[i % colors.length] ?? '#ffffff'));
	for (const string of strings) {
		const curve = new THREE.CatmullRomCurve3(
			string.wire.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
		);
		const tube = new THREE.TubeGeometry(curve, string.wire.length * 2, 0.008, 3, false);
		add(tube, wire, 0, 0, 0, parent, { cast: false, receive: false });
	}
	bulbs.forEach((bulb, i) => {
		const color = `#${lit[i]?.getHexString() ?? 'ffffff'}`;
		const material = noLine(materials.basic(color));
		add(sph(radius, 8, 6), material, bulb.x, bulb.y, bulb.z, parent, {
			cast: false,
			receive: false,
		});
	});
	const positions = new Float32Array(bulbs.flatMap((bulb) => [bulb.x, bulb.y, bulb.z]));
	const glowColors = new Float32Array(lit.flatMap((color) => [color.r, color.g, color.b]));
	const glows = glowPoints(textures.glow, positions, glowColors, glow, 0.85, parent);
	if (reducedMotion) return;
	const color = glows.geometry.getAttribute('color');
	onFrame((_dt, time) => {
		lit.forEach((base, i) => {
			// Each at its own pace and phase, so that they never pulse together.
			const wave = 0.5 + 0.5 * Math.sin(time * (1.1 + (i % 3) * 0.45) + i * 2.399);
			const k = DIMMEST + (1 - DIMMEST) * wave;
			color.setXYZ(i, base.r * k, base.g * k, base.b * k);
		});
		color.needsUpdate = true;
	});
}
