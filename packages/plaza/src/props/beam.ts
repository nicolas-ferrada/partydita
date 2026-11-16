// A beam of light: a soft cone that adds its color to what's behind it, from a lamp down onto what
// it lights, or swept across the table from a light out of sight or on the stage.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { backFaces } from '../kit/backFaces';
import { dynamic, noLine } from '../kit/marks';
import type { Spot } from '../layout';
import type { SceneKit } from '../sceneKit';

export interface BeamLook {
	readonly color: string;
	/** How long it is, from where it shines from, in metres. */
	readonly length: number;
	/** Its radius at its far end. */
	readonly radius: number;
	readonly opacity: number;
	/**
	 * Brightest where it shines from, as a lamp's in sight; or where it lands, fading toward a
	 * source out of sight.
	 */
	readonly bright: 'source' | 'end';
}

/** A beam shining down from the origin, `length` long, its far end at -y. */
export function buildBeam({ textures }: SceneKit, look: BeamLook): THREE.Mesh {
	const cone = new THREE.ConeGeometry(look.radius, look.length, 20, 1, true);
	cone.translate(0, -look.length / 2, 0);
	if (look.bright === 'end') {
		const uv = cone.getAttribute('uv');
		for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
	}
	// One-sided, with its inside as a copy, so that it draws once: a double-sided see-through
	// material draws twice, and added light doesn't care in which order.
	const geometry = mergeGeometries([cone, backFaces(cone)]);
	if (!geometry) throw new Error('The plaza could not merge a beam');
	const material = noLine(
		new THREE.MeshBasicMaterial({
			color: look.color,
			map: textures.fade,
			transparent: true,
			opacity: look.opacity,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			toneMapped: false,
		}),
	);
	const mesh = new THREE.Mesh(geometry, material);
	mesh.castShadow = mesh.receiveShadow = false;
	return mesh;
}

export interface Sweep {
	/** Where it shines from, in the plaza, which it's placed at. */
	readonly from: { readonly x: number; readonly y: number; readonly z: number };
	/** Where it lands, at the middle of its sweep, on the ground or on the table (`y`). */
	readonly to: { readonly x: number; readonly y: number; readonly z: number };
	/** Which way across, and how far either side, it sweeps, in metres. */
	readonly across: Spot;
	/** How long one sweep there and back takes, in seconds, and where in it it starts, from 0 to 1. */
	readonly period: number;
	readonly phase: number;
}

const DOWN = new THREE.Vector3(0, -1, 0);

/**
 * A beam that sweeps where it lands to and fro, on the plaza's clock, built to stand at `sweep.from`;
 * with less motion, held still at the middle of its sweep.
 */
export function buildSweepingBeam(
	kit: SceneKit,
	look: Omit<BeamLook, 'length'>,
	sweep: Sweep,
): THREE.Object3D {
	const { from, to, across } = sweep;
	const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
	const pivot = dynamic(new THREE.Group());
	pivot.add(buildBeam(kit, { ...look, length }));
	const aim = new THREE.Vector3();
	const point = (swing: number): void => {
		aim.set(to.x + across.x * swing - from.x, to.y - from.y, to.z + across.z * swing - from.z);
		pivot.quaternion.setFromUnitVectors(DOWN, aim.normalize());
	};
	point(0);
	if (!kit.reducedMotion)
		kit.onFrame((_dt, time) =>
			point(Math.sin(((time / sweep.period + sweep.phase) % 1) * Math.PI * 2)),
		);
	return pivot;
}
