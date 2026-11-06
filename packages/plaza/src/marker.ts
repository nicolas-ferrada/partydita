// The ring on the ground where a tap sends the player: it shows where, then grows and fades away.
import * as THREE from 'three';
import { dynamic, noLine } from './kit/marks';
import { P } from './kit/palette';
import { groundHeight } from './nav/walkable';
import type { SceneKit } from './sceneKit';

/** How long the ring shows, in seconds. */
const LIFE = 0.7;

/** How much the ring grows over its life, as a share of its size: a pulse that's only for show. */
const GROWTH = 0.84;

/** How high above the ground the ring lies, in metres, so the ground never shows through it. */
const LIFT = 0.025;

export interface Marker {
	/** Marks (x, z) on the ground, for a moment. */
	show(x: number, z: number): void;
}

export function buildMarker(
	kit: Pick<SceneKit, 'materials' | 'onFrame' | 'reducedMotion'>,
	parent: THREE.Object3D,
): Marker {
	const material = noLine(kit.materials.basic(P.pink, { transparent: true, depthWrite: false }));
	const ring = dynamic(new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 32), material));
	ring.rotation.x = -Math.PI / 2;
	parent.add(ring);
	// It starts spent but showing, unseen at no opacity, so that the plaza compiles its program before
	// the first frame rather than stall on the first tap. That frame hides it.
	material.opacity = 0;
	let age = LIFE;

	kit.onFrame((dt) => {
		if (!ring.visible) return;
		age += dt;
		if (age >= LIFE) {
			ring.visible = false;
			return;
		}
		const t = age / LIFE;
		ring.scale.setScalar(kit.reducedMotion ? 1 : 1 + GROWTH * t);
		material.opacity = 1 - t;
	});

	return {
		show(x, z) {
			ring.position.set(x, groundHeight(x, z) + LIFT, z);
			ring.scale.setScalar(1);
			material.opacity = 1;
			age = 0;
			ring.visible = true;
		},
	};
}
