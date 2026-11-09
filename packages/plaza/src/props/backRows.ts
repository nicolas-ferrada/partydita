// The benches the tables' back rows sit on: each plank of them (benches.ts) on two legs, as high as
// its seat. Plain boxes, which the static merge takes into the draw calls the plaza already has.
import type * as THREE from 'three';
import { PLANK } from '../benches';
import { shade } from '../kit/color';
import { P } from '../kit/palette';
import { add, box, group } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';
import { TABLES } from '../tables';

/** How thick a plank is, in metres. */
const THICK = 0.07;
/** How far each leg stands in from the plank's end, and how wide it is, in metres. */
const LEG = { inset: 0.12, side: 0.07 };

export function buildBackRows({ materials }: SceneKit, parent: THREE.Object3D): void {
	const wood = materials.toon(P.wood);
	const edge = materials.toon(shade(P.wood, 0.2));
	const leg = materials.toon(P.dark);
	for (const { planks } of TABLES) {
		for (const { x, z, facing, height, width } of planks) {
			const legHeight = height - THICK;
			const g = group(x, 0, z, parent, facing);
			add(box(width, THICK, PLANK.depth), wood, 0, height - THICK / 2, 0, g);
			add(box(width, 0.03, 0.05), edge, 0, legHeight - 0.015, PLANK.depth / 2 - 0.03, g);
			for (const side of [-1, 1]) {
				const lx = side * (width / 2 - LEG.inset);
				add(box(LEG.side, legHeight, PLANK.depth - 0.1), leg, lx, legHeight / 2, 0, g);
			}
		}
	}
}
