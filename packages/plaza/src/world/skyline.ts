// The town beyond the plaza: flat purple silhouettes of roofs, domes and palms, with no ink line.
import * as THREE from 'three';
import { noLine } from '../kit/marks';
import { add, box, cyl, sph } from '../kit/shapes';

/** A seeded random sequence, so the skyline is the same on every device and every load. */
function seeded(seed: number): () => number {
	let s = seed;
	return () => {
		s = (s * 9301 + 49297) % 233280;
		return s / 233280;
	};
}

export function buildSkyline(root: THREE.Object3D): void {
	// White vertex colors, so the skyline shares the unlit vertex-colored program.
	const material = noLine(new THREE.MeshBasicMaterial({ color: '#8E4F8C', vertexColors: true }));
	const rnd = seeded(7);
	const unlit = { cast: false, receive: false } as const;
	// Behind the back row of houses.
	let x = -24;
	while (x < 24) {
		const w = 1.2 + rnd() * 1.8;
		const h = 1.0 + rnd() * 1.9;
		add(box(w, h, 1.4), material, x + w / 2, h / 2, -12.8 - rnd() * 1.6, root, unlit);
		if (rnd() < 0.25) add(sph(w * 0.35, 16, 8), material, x + w / 2, h, -12.9, root, unlit);
		x += w + 0.05;
	}
	// Behind the west row.
	let z = -14;
	while (z < 14) {
		const w = 1.2 + rnd() * 1.8;
		const h = 1.0 + rnd() * 1.9;
		add(box(1.4, h, w), material, -14.6 - rnd() * 1.4, h / 2, z + w / 2, root, unlit);
		z += w + 0.05;
	}
	// Palms.
	for (const px of [-14, -6.5, 1.5, 11]) {
		add(cyl(0.12, 0.16, 4.2, 8), material, px, 2.1, -11.2, root, { ...unlit, rz: 0.08 });
		for (let i = 0; i < 6; i++) {
			add(
				sph(1, 10, 6),
				material,
				px - 0.17 + Math.cos(i) * 0.6,
				4.25 - Math.abs(Math.sin(i)) * 0.2,
				-11.2 + Math.sin(i * 2) * 0.4,
				root,
				{ ...unlit, s: [0.85, 0.16, 0.3], ry: i, rz: 0.25 * Math.cos(i) },
			);
		}
	}
}
