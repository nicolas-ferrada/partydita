// A decorated tree: four tiers of boughs on a trunk in a red stand, baubles, a string of lights wound
// round it, and a glowing star on top.
import * as THREE from 'three';
import { glowQuad } from '../../kit/glow';
import { noLine } from '../../kit/marks';
import { P } from '../../kit/palette';
import { add, cyl, group, sph } from '../../kit/shapes';
import type { Spot } from '../../layout';
import type { SceneKit } from '../../sceneKit';
import { TREE_REACH } from '../seasons';
import { drawStrings } from './bulbs';
import { wound } from './strings';

/**
 * Each tier of boughs: its radius at the foot, as a share of the tree's reach, its height, and where
 * its foot is, in metres: about three avatars tall, star and all.
 */
const TIERS = [
	{ r: 1, h: 1.06, y: 0.5 },
	{ r: 0.82, h: 0.95, y: 1.06 },
	{ r: 0.62, h: 0.8, y: 1.59 },
	{ r: 0.42, h: 0.67, y: 2.07 },
] as const;
const GREENS = ['#1E8A57', '#26A065'] as const;
const TOP = 2.74;
const BAUBLES = [P.red, P.yellow, P.sky, P.pink] as const;

/** The radius of the boughs at height `y`, on the tier whose slope is outermost there. */
function boughsAt(y: number): number {
	let r = 0;
	for (const tier of TIERS) {
		const t = (y - tier.y) / tier.h;
		if (t >= 0 && t <= 1) r = Math.max(r, tier.r * TREE_REACH * (1 - t));
	}
	return r;
}

/** A five-pointed star, `r` from its middle to a point, facing +z. */
function star(r: number): THREE.ExtrudeGeometry {
	const shape = new THREE.Shape();
	for (let i = 0; i < 10; i++) {
		const angle = Math.PI / 2 + (i * Math.PI) / 5;
		const d = i % 2 === 0 ? r : r * 0.45;
		const [x, y] = [Math.cos(angle) * d, Math.sin(angle) * d];
		if (i === 0) shape.moveTo(x, y);
		else shape.lineTo(x, y);
	}
	shape.closePath();
	const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false });
	geometry.translate(0, 0, -0.03);
	return geometry;
}

/** The tree at `at`, its lights in `colors`, into `parent`. */
export function buildTree(
	kit: SceneKit,
	parent: THREE.Object3D,
	at: Spot,
	colors: readonly string[],
): void {
	const { materials, textures } = kit;
	const g = group(at.x, 0, at.z, parent);
	add(cyl(0.34, 0.38, 0.34, 20), materials.toon(P.red), 0, 0.17, 0, g);
	add(cyl(0.385, 0.385, 0.06, 20), materials.toon(P.yellow), 0, 0.27, 0, g);
	add(cyl(0.1, 0.11, 0.3, 10), materials.toon('#8A5A3B'), 0, 0.46, 0, g);
	TIERS.forEach((tier, i) => {
		const cone = new THREE.ConeGeometry(tier.r * TREE_REACH, tier.h, 20, 1);
		add(cone, materials.toon(GREENS[i % 2] ?? P.grass), 0, tier.y + tier.h / 2, 0, g);
	});
	// The baubles, round each tier near its foot, set out a little from the boughs.
	TIERS.forEach((tier, i) => {
		const count = 6 - i;
		for (let k = 0; k < count; k++) {
			const angle = ((k + i * 0.5) / count) * Math.PI * 2 + 0.3;
			const y = tier.y + tier.h * 0.18;
			const r = boughsAt(y) + 0.02;
			const color = BAUBLES[(k + i) % BAUBLES.length] ?? P.red;
			add(
				sph(0.075, 14, 10),
				materials.toon(color),
				Math.cos(angle) * r,
				y,
				Math.sin(angle) * r,
				g,
				{
					cast: false,
				},
			);
		}
	});
	const lights = wound(
		{ x: 0, z: 0, low: 0.6, high: TOP - 0.22, foot: boughsAt(0.6) + 0.02, top: 0.14 },
		3.5,
		0.22,
		0.8,
	);
	// Wound round the tiers' slopes rather than the straight line between its ends.
	const onBoughs = {
		wire: lights.wire.map((p) => withRadius(p, boughsAt(p.y) + 0.015)),
		bulbs: lights.bulbs.map((p) => withRadius(p, boughsAt(p.y) + 0.03)),
	};
	drawStrings(kit, g, [onBoughs], colors, { radius: 0.04, glow: 0.4 });
	add(star(0.26), noLine(materials.basic(P.yellow)), 0, TOP + 0.16, 0, g, { cast: false });
	const glow = glowQuad(
		textures.glow,
		{ color: '#FFD98A', width: 1.4, height: 1.4, opacity: 0.7 },
		g,
	);
	glow.position.y = TOP + 0.16;
}

/** `p` moved out or in from the tree's axis, along the same bearing, to `r`. */
function withRadius(p: { x: number; y: number; z: number }, r: number) {
	const d = Math.hypot(p.x, p.z) || 1;
	return { x: (p.x / d) * r, y: p.y, z: (p.z / d) * r };
}
