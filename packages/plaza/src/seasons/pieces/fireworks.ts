// Fireworks over the stage: every shell's rocket and sparks as one cloud of glowing points, moved on
// each frame; with less motion, a few bursts held still.
import * as THREE from 'three';
import { glowPoints } from '../../kit/glow';
import type { SceneKit } from '../../sceneKit';
import { DIRECTIONS, FADE, RISE, risingAt, SHELLS, shellAt, sparkAt, sparkLight } from './bursts';

/** How big a spark's glow is, and a rocket's, in metres. */
const SPARK = 0.7;

/** The age each of a few shells is held at with less motion: burst, and still bright. */
const STILL = [RISE + 0.5, RISE + 0.7, RISE + 0.35] as const;

/** Each shell's points: its rocket, then its sparks. */
const PER_SHELL = 1 + DIRECTIONS.length;

/** Fireworks in `colors` into `parent`. */
export function buildFireworks(
	{ textures, onFrame, reducedMotion }: SceneKit,
	parent: THREE.Object3D,
	colors: readonly string[],
): void {
	const palette = colors.map((color) => new THREE.Color(color));
	const count = SHELLS * PER_SHELL;
	const points = glowPoints(
		textures.glow,
		new Float32Array(count * 3),
		new Float32Array(count * 3),
		SPARK,
		1,
		parent,
	);
	const position = points.geometry.getAttribute('position');
	const color = points.geometry.getAttribute('color');
	const white = new THREE.Color('#FFF4D6');

	/** Puts shell `i` where it is at `age` on its round. */
	const place = (i: number, time: number, age?: number): void => {
		const found = shellAt(i, time, palette.length);
		const shell = age === undefined ? found : { ...found, age };
		const base = i * PER_SHELL;
		const rising = shell.age < RISE;
		const rocket = risingAt(shell, Math.min(1, shell.age / RISE));
		position.setXYZ(base, rocket.x, rocket.y, rocket.z);
		const glint = rising ? 0.9 : 0;
		color.setXYZ(base, white.r * glint, white.g * glint, white.b * glint);
		const after = shell.age - RISE;
		const light = rising ? 0 : sparkLight(after);
		const hue = palette[shell.color] ?? white;
		DIRECTIONS.forEach((direction, k) => {
			const spark = sparkAt(shell.burst, direction, Math.max(0, after));
			position.setXYZ(base + 1 + k, spark.x, spark.y, spark.z);
			// The last moments flicker, spark by spark.
			const flicker = after > FADE * 0.6 && (k + Math.floor(time * 20)) % 3 === 0 ? 0.4 : 1;
			const bright = light * flicker;
			color.setXYZ(base + 1 + k, hue.r * bright, hue.g * bright, hue.b * bright);
		});
	};
	const changed = (): void => {
		position.needsUpdate = true;
		color.needsUpdate = true;
	};
	if (reducedMotion) {
		STILL.forEach((age, i) => place(i, 0, age));
		changed();
		return;
	}
	onFrame((_dt, time) => {
		for (let i = 0; i < SHELLS; i++) place(i, time);
		changed();
	});
}
