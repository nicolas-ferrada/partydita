// What Tutti Frutti's picnic table had, back on the one table: its fruit bowl, and its hourglass, a
// small one now.
import * as THREE from 'three';
import { backFaces } from '../kit/backFaces';
import { noLine } from '../kit/marks';
import { P } from '../kit/palette';
import { add, cyl, sph } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

/** A sky blue bowl of fruit, 0.56 m across: an orange, an apple, grapes and a banana. */
export function buildFruitBowl({ materials, retess }: SceneKit): THREE.Group {
	const { toon } = materials;
	const g = new THREE.Group();
	// The bowl's outside on the shared material, and its inside as a one-sided copy of its own.
	const bowl = retess.geometry(
		new THREE.SphereGeometry(0.28, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
	);
	add(bowl, toon(P.sky), 0, 0.28, 0, g);
	add(backFaces(bowl), noLine(materials.plainToon(P.sky)), 0, 0.28, 0, g);
	add(sph(0.11), toon('#FF9F3B'), -0.1, 0.3, 0.02, g);
	add(sph(0.1), toon(P.red), 0.1, 0.31, 0.05, g);
	add(cyl(0.012, 0.012, 0.08, 5), toon('#5C3A21'), 0.1, 0.43, 0.05, g);
	for (const [x, y, z] of [
		[0.02, 0.36, -0.1],
		[0.08, 0.33, -0.13],
		[-0.04, 0.33, -0.14],
		[0.03, 0.3, -0.17],
	] as const) {
		add(sph(0.045, 10, 8), toon('#9B5DE5'), x, y, z, g);
	}
	add(new THREE.TorusGeometry(0.17, 0.045, 8, 18, 1.7), toon('#FFD84A'), -0.02, 0.36, 0.05, g, {
		rx: -1.2,
		rz: 0.6,
	});
	return g;
}

/** An hourglass, 1.18 m high at `scale` 1, its sand run mostly down. */
export function buildHourglass({ materials, textures }: SceneKit, scale = 1): THREE.Group {
	const g = new THREE.Group();
	const wood = materials.toon('#A8643A');
	add(cyl(0.4, 0.4, 0.12, 24), wood, 0, 0.06, 0, g);
	add(cyl(0.4, 0.4, 0.12, 24), wood, 0, 1.12, 0, g);
	for (let i = 0; i < 3; i++) {
		const a = (i / 3) * Math.PI * 2 + 0.5;
		add(cyl(0.035, 0.035, 0.96, 8), wood, Math.cos(a) * 0.33, 0.59, Math.sin(a) * 0.33, g);
	}
	const profile = [
		[0.01, 0.12],
		[0.27, 0.14],
		[0.28, 0.32],
		[0.05, 0.59],
		[0.28, 0.86],
		[0.27, 1.04],
		[0.01, 1.06],
	].map(([x = 0, y = 0]) => new THREE.Vector2(x, y));
	// A plain white map, so the glass shares its program with the other see-through toons.
	const glass = materials.toonWith('#E4F7FF', {
		transparent: true,
		opacity: 0.45,
		depthWrite: false,
		map: textures.white,
	});
	add(new THREE.LatheGeometry(profile, 28), glass, 0, 0, 0, g, { cast: false });
	const sand = materials.toon('#FFB45C');
	add(new THREE.ConeGeometry(0.2, 0.2, 20), sand, 0, 0.75, 0, g, { rx: Math.PI });
	add(new THREE.ConeGeometry(0.24, 0.22, 20), sand, 0, 0.24, 0, g);
	add(cyl(0.012, 0.012, 0.32, 5), noLine(materials.basic('#FFB45C')), 0, 0.46, 0, g);
	g.scale.setScalar(scale);
	return g;
}
