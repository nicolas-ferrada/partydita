// The table every game is played at: a crescent of wood on a dark base, with a strip of felt along
// its top and a bit of each game on it.
import * as THREE from 'three';
import { shade } from '../kit/color';
import { P } from '../kit/palette';
import { add } from '../kit/shapes';
import { ON_TABLE, onTable, TABLE, type OnTable } from '../layout';
import type { SceneKit } from '../sceneKit';
import { buildEnvelope, buildMask } from './impostor';
import { buildTile } from './tutti';
import { buildBuzzer } from './trivia';
import { buildChips, cardDealer } from './twentyOne';

const DEG = Math.PI / 180;

/** How thick its top is, how far in its base stands from the top's edge, and its felt's. */
const THICK = 0.08;
const BASE_IN = 0.12;
const FELT_IN = 0.1;

/** Points along an arc `r` round the table's middle, from `from` to `to` degrees round. */
function arcPoints(r: number, from: number, to: number, steps: number): THREE.Vector2[] {
	return Array.from({ length: steps + 1 }, (_, i) => {
		const angle = (TABLE.middle + from + ((to - from) * i) / steps) * DEG;
		// Drawn in (x, -z), then turned flat.
		return new THREE.Vector2(
			TABLE.centre.x + Math.cos(angle) * r,
			-(TABLE.centre.z + Math.sin(angle) * r),
		);
	});
}

/**
 * A round end of the band `half` to each side of the table's curve, at `round` degrees round: half
 * a turn round the end of its middle line, past the end, from `from` radians round it as the curve
 * counts its angles, 0 being its outer side and PI its inner one.
 */
function endPoints(half: number, round: number, from: number, steps: number): THREE.Vector2[] {
	const angle = (TABLE.middle + round) * DEG;
	const x = TABLE.centre.x + Math.cos(angle) * TABLE.radius;
	const z = TABLE.centre.z + Math.sin(angle) * TABLE.radius;
	return Array.from({ length: steps + 1 }, (_, i) => {
		const t = angle + from + (i / steps) * Math.PI;
		return new THREE.Vector2(x + Math.cos(t) * half, -(z + Math.sin(t) * half));
	});
}

/** The table's top seen from above, `inset` in from its edge, as a flat shape. */
function outline(inset: number): THREE.Shape {
	const half = TABLE.half - inset;
	const steps = 48;
	return new THREE.Shape([
		...arcPoints(TABLE.radius + half, -TABLE.sweep, TABLE.sweep, steps),
		...endPoints(half, TABLE.sweep, 0, 10).slice(1, -1),
		...arcPoints(TABLE.radius - half, TABLE.sweep, -TABLE.sweep, steps),
		...endPoints(half, -TABLE.sweep, Math.PI, 10).slice(1, -1),
	]);
}

/** A slab of the table's outline, `inset` in, from `low` to `high`. */
function slab(inset: number, low: number, high: number): THREE.ExtrudeGeometry {
	const g = new THREE.ExtrudeGeometry(outline(inset), {
		depth: high - low,
		bevelEnabled: false,
		curveSegments: 1,
	});
	g.rotateX(-Math.PI / 2);
	g.translate(0, low, 0);
	return g;
}

/** Puts `object` on the table's top at `on`, turned `turn` from the way its curve runs there. */
function onTop(parent: THREE.Object3D, object: THREE.Object3D, on: OnTable, turn = 0): void {
	const { x, z } = onTable(on);
	object.position.set(x, TABLE.top + object.position.y, z);
	object.rotation.y += turn - on.round * DEG;
	parent.add(object);
}

export function buildTable(kit: SceneKit, parent: THREE.Object3D): void {
	const { materials } = kit;
	add(slab(BASE_IN, 0, TABLE.top - THICK), materials.toon(shade(P.wood, 0.35)), 0, 0, 0, parent);
	add(slab(0, TABLE.top - THICK, TABLE.top), materials.toon(P.wood), 0, 0, 0, parent);
	add(slab(FELT_IN, TABLE.top, TABLE.top + 0.006), materials.toon('#4E3192'), 0, 0, 0, parent, {
		cast: false,
	});

	// The Impostor's mask, tilted up a little toward the plaza's front, and its envelopes.
	const mask = buildMask(kit);
	mask.position.y = 0.025;
	mask.rotation.set(-Math.PI / 2 + 0.45, 0, 0.12);
	onTop(parent, mask, ON_TABLE.mask);
	for (const envelope of ON_TABLE.envelopes)
		onTop(parent, buildEnvelope(kit), envelope, envelope.turn);

	// The word games' tiles: an A and an Ñ.
	ON_TABLE.tiles.forEach((tile, i) =>
		onTop(parent, buildTile(materials, i === 0 ? 'A' : 'N'), tile, tile.turn),
	);

	onTop(parent, buildBuzzer(kit), ON_TABLE.buzzer);

	// 21's hand, face up, the deck face down beside it, and the chips.
	const cards = new THREE.Group();
	const deal = cardDealer(materials, cards);
	const faces = ['hearts', 'spades', 'diamonds'] as const;
	ON_TABLE.cards.forEach((card, i) => {
		const { x, z } = onTable(card);
		deal(faces[i] ?? 'back', x, TABLE.top + 0.006 + i * 0.002, z, card.turn - card.round * DEG);
	});
	const deck = onTable(ON_TABLE.deck);
	for (let i = 0; i < 3; i++)
		deal(
			'back',
			deck.x,
			TABLE.top + 0.006 + i * 0.01,
			deck.z,
			ON_TABLE.deck.turn - ON_TABLE.deck.round * DEG,
		);
	parent.add(cards);
	ON_TABLE.chips.forEach((stack, k) => onTop(parent, buildChips(materials, stack.count, k), stack));
}
