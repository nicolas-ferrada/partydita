// A cloth over the table's top, a little in from its edges: of one color or a drawn pattern, or in
// parts round its curve, each its own, as a game's dressing lays it.
import * as THREE from 'three';
import { canvasTexture } from '../kit/canvasTexture';
import { add } from '../kit/shapes';
import { TABLE } from '../layout';
import type { SceneKit } from '../sceneKit';
import { horseshoe, slab } from './table';

/** How far in from the top's edges a cloth lies, and how thick it is, in metres. */
const INSET = 0.06;
const THICK = 0.008;

/** A part of a cloth: its color, from `from` to `to` degrees round the table's middle. */
export interface ClothPart {
	readonly color: string;
	readonly from: number;
	readonly to: number;
}

/** A cloth of `parts`, side by side round the table's curve, built in the plaza's own place. */
export function buildCloth({ materials }: SceneKit, parts: readonly ClothPart[]): THREE.Group {
	const g = new THREE.Group();
	for (const { color, from, to } of parts)
		add(
			slab(horseshoe(-INSET, from, to), TABLE.top, TABLE.top + THICK),
			materials.toon(color),
			0,
			0,
			0,
			g,
		);
	return g;
}

/** `build` with what it builds lifted onto a cloth's top. */
export const onCloth =
	<T extends THREE.Object3D>(build: (kit: SceneKit, seat: number) => T) =>
	(kit: SceneKit, seat: number): T => {
		const object = build(kit, seat);
		object.position.y += THICK;
		return object;
	};

/** A cloth of one color over the whole top. */
export const wholeCloth = (kit: SceneKit, color: string): THREE.Group =>
	buildCloth(kit, [{ color, from: -TABLE.sweep, to: TABLE.sweep }]);

/** How many of a gingham's checks a metre holds. */
const CHECKS = 7;

/** A picnic's gingham over the whole top: red and white checks, about 14 cm each. */
export function buildGingham({ materials }: SceneKit, red: string): THREE.Group {
	// One check across and one down, of the cloth's metres, as its top maps them (x and -z).
	const map = canvasTexture(
		64,
		64,
		(g, w, h) => {
			g.fillStyle = '#FFF6EE';
			g.fillRect(0, 0, w, h);
			g.globalAlpha = 0.55;
			g.fillStyle = red;
			g.fillRect(0, 0, w / 2, h);
			g.fillRect(0, 0, w, h / 2);
		},
		[CHECKS / 2, CHECKS / 2],
	);
	const g = new THREE.Group();
	add(
		slab(horseshoe(-INSET), TABLE.top, TABLE.top + THICK),
		materials.toonWith('#ffffff', { map }),
		0,
		0,
		0,
		g,
	);
	return g;
}
