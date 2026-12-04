// What stands on the table's top with no dressing on, the Zapping's look: the top in the wheel's six
// colors round its curve, the prize wheel in the middle, and a little of each game round it. The
// Zapping is the game the table recommends, so a room that holds it shows the table as it drew
// before the room said so, and only another game's dressing changes it.
import * as THREE from 'three';
import { BRIGHT, P } from '../kit/palette';
import { ON_TABLE, onTable, TABLE, type OnTable } from '../layout';
import type { SceneKit } from '../sceneKit';
import { buildCloth, onCloth } from './cloth';
import { buildEnvelope } from './impostor';
import { buildNumberPaddle, buildOptionPaddles } from './paddles';
import { buildPlace } from './paper';
import { buildBuzzer } from './trivia';
import { buildTile, GLYPHS } from './tutti';
import { buildChips, cardDealer } from './twentyOne';
import { buildWheel } from './wheel';

const DEG = Math.PI / 180;

/** The cloth's parts round the curve, one of each bright color, as the wheel's wedges. */
const PARTS = BRIGHT.map((color, i) => ({
	color,
	from: -TABLE.sweep + (2 * TABLE.sweep * i) / BRIGHT.length,
	to: -TABLE.sweep + (2 * TABLE.sweep * (i + 1)) / BRIGHT.length,
}));

/** Puts what `build` builds on the cloth at `on`, turned `turn` from the way the curve runs there. */
function onTop(
	kit: SceneKit,
	parent: THREE.Object3D,
	build: (kit: SceneKit) => THREE.Object3D,
	on: OnTable & { readonly turn?: number },
): void {
	const object = onCloth(build)(kit, 0);
	const { x, z } = onTable(on);
	object.position.set(x, TABLE.top + object.position.y, z);
	object.rotation.y += (on.turn ?? 0) - on.round * DEG;
	parent.add(object);
}

/** Builds what stands on the table's top with no dressing on in `parent`. */
export function buildPlainTop(kit: SceneKit, parent: THREE.Object3D): void {
	parent.add(buildCloth(kit, PARTS));
	onTop(kit, parent, buildWheel, ON_TABLE.wheel);
	onTop(kit, parent, buildEnvelope, ON_TABLE.envelope);
	onTop(kit, parent, (k) => buildPlace(k, 0), ON_TABLE.paper);
	onTop(
		kit,
		parent,
		({ materials }) => {
			const tile = buildTile(materials, GLYPHS.A);
			tile.scale.setScalar(0.7);
			return tile;
		},
		ON_TABLE.tile,
	);
	onTop(
		kit,
		parent,
		(k) => {
			const buzzer = buildBuzzer(k);
			buzzer.scale.setScalar(0.6);
			return buzzer;
		},
		ON_TABLE.buzzer,
	);
	onTop(kit, parent, (k) => buildNumberPaddle(k, 10, P.mint), ON_TABLE.ten);
	onTop(kit, parent, buildOptionPaddles, ON_TABLE.paddles);
	onTop(
		kit,
		parent,
		({ materials }) => {
			const g = new THREE.Group();
			const deal = cardDealer(materials, g);
			deal('back', -0.05, 0.006, 0, 0.15);
			deal('hearts', 0.07, 0.012, 0.02, -0.1);
			return g;
		},
		ON_TABLE.cards,
	);
	onTop(
		kit,
		parent,
		({ materials }) => buildChips(materials, ON_TABLE.chips.count, 0),
		ON_TABLE.chips,
	);
}
