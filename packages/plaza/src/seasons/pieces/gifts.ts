// A pile of gifts on the ground: wrapped boxes, each tied with a ribbon and a bow, one on another.
import type * as THREE from 'three';
import { noLine } from '../../kit/marks';
import { P } from '../../kit/palette';
import { add, box, group, sph } from '../../kit/shapes';
import type { Spot } from '../../layout';
import type { SceneKit } from '../../sceneKit';

/** A box: its size, where it stands in the pile and how it's turned, its paper and its ribbon. */
interface Gift {
	readonly w: number;
	readonly h: number;
	readonly d: number;
	readonly x: number;
	readonly y: number;
	readonly z: number;
	readonly turn: number;
	readonly paper: string;
	readonly ribbon: string;
}

/** Within GIFTS_REACH of the pile's middle. */
const GIFTS: readonly Gift[] = [
	{ w: 0.46, h: 0.38, d: 0.42, x: 0, y: 0, z: 0, turn: 0, paper: P.red, ribbon: P.yellow },
	{ w: 0.34, h: 0.3, d: 0.34, x: 0.34, y: 0, z: 0.12, turn: 0.45, paper: P.sky, ribbon: P.pink },
	{ w: 0.3, h: 0.24, d: 0.4, x: -0.28, y: 0, z: 0.16, turn: -0.3, paper: P.yellow, ribbon: P.red },
	{
		w: 0.26,
		h: 0.24,
		d: 0.26,
		x: 0.02,
		y: 0.38,
		z: 0.02,
		turn: 0.55,
		paper: P.mint,
		ribbon: P.pink,
	},
];

/** How wide a ribbon is, and how far it stands proud of the paper. */
const RIBBON = 0.06;
const PROUD = 0.006;

function buildGift({ materials }: SceneKit, parent: THREE.Object3D, gift: Gift): void {
	const g = group(gift.x, gift.y, gift.z, parent, gift.turn);
	const { w, h, d } = gift;
	add(box(w, h, d), materials.toon(gift.paper), 0, h / 2, 0, g);
	const ribbon = noLine(materials.plainToon(gift.ribbon));
	add(box(w + PROUD * 2, h + PROUD, RIBBON), ribbon, 0, h / 2 + PROUD / 2, 0, g);
	add(box(RIBBON, h + PROUD, d + PROUD * 2), ribbon, 0, h / 2 + PROUD / 2, 0, g);
	// The bow: two loops and a knot.
	const bow = materials.toon(gift.ribbon);
	for (const side of [-1, 1]) {
		add(sph(0.05, 12, 8), bow, side * 0.045, h + 0.035, 0, g, {
			s: [1, 0.7, 0.55],
			rz: side * 0.5,
		});
	}
	add(sph(0.025, 10, 8), bow, 0, h + 0.03, 0, g);
}

/** The pile at `at`, turned `turn` radians, into `parent`. */
export function buildGifts(kit: SceneKit, parent: THREE.Object3D, at: Spot, turn: number): void {
	const pile = group(at.x, 0, at.z, parent, turn);
	for (const gift of GIFTS) buildGift(kit, pile, gift);
}
