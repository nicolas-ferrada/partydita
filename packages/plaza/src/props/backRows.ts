// The benches the tables' back rows sit on: under each seat of a back row, a short plank on two
// legs, as high as the seat, across the way it faces and as wide as the room to its nearest
// neighbour on the row, so that the planks of a row join into one bench that follows it, straight
// or curved. Plain boxes, which the static merge takes into the draw calls the plaza already has.
import type * as THREE from 'three';
import { shade } from '../kit/color';
import { P } from '../kit/palette';
import { add, box, group } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';
import { TABLES } from '../tables';

/** The plank's depth and thickness, and the widest it gets, in metres. */
const PLANK = { depth: 0.42, thick: 0.07, widest: 1.0 };
/** How far each leg stands in from the plank's end, and how wide it is, in metres. */
const LEG = { inset: 0.12, side: 0.07 };

export function buildBackRows({ materials }: SceneKit, parent: THREE.Object3D): void {
	const wood = materials.toon(P.wood);
	const edge = materials.toon(shade(P.wood, 0.2));
	const leg = materials.toon(P.dark);
	for (const { backRow: row } of TABLES) {
		for (const seat of row) {
			const nearest = Math.min(
				PLANK.widest,
				...row
					.filter((other) => other !== seat)
					.map((other) => Math.hypot(other.x - seat.x, other.z - seat.z)),
			);
			const width = nearest - 0.02;
			const legHeight = seat.height - PLANK.thick;
			const g = group(seat.x, 0, seat.z, parent, seat.facing);
			add(box(width, PLANK.thick, PLANK.depth), wood, 0, seat.height - PLANK.thick / 2, 0, g);
			add(box(width, 0.03, 0.05), edge, 0, legHeight - 0.015, PLANK.depth / 2 - 0.03, g);
			for (const side of [-1, 1]) {
				const x = side * (width / 2 - LEG.inset);
				add(box(LEG.side, legHeight, PLANK.depth - 0.1), leg, x, legHeight / 2, 0, g);
			}
		}
	}
}
