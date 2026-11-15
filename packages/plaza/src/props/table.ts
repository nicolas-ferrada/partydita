// The table every game is played at: a horseshoe counter, a cream stone top on a wooden edge over a
// peach body on a deep orange base, a clay pot on each arm, a pouf of its own color at each seat,
// and, apart, the bit of each game that stands on its top while no dressing is on.
import * as THREE from 'three';
import { shade } from '../kit/color';
import { P } from '../kit/palette';
import { add, box, cyl, sph } from '../kit/shapes';
import { ON_TABLE, onArm, onTable, POUF, TABLE, type OnTable } from '../layout';
import type { SceneKit } from '../sceneKit';
import { tableOf } from '../tables';
import { buildEnvelope, buildMask } from './impostor';
import { buildTile, GLYPHS } from './tutti';
import { buildBuzzer } from './trivia';
import { buildChips, cardDealer } from './twentyOne';

const DEG = Math.PI / 180;

/** Its colors: the top's stone, its wooden edge, its body, and the base it stands on. */
const STONE = P.stone;
const EDGE = '#B8733A';
const BODY = '#FFC49A';
const BASE = P.terra;

/**
 * Each pouf's color, from the left as the strip shows them: the plaza's six bright colors, each
 * between two of its deeper ones, so that no two side by side are alike and they read as a set.
 */
const POUFS = [
	P.pink,
	P.blue,
	P.yellow,
	P.violet,
	P.mint,
	P.red,
	P.sky,
	P.magenta,
	P.orange,
	P.teal,
	P.lilac,
	P.grass,
] as const;

/** How thick its top is, how high its base stands, and how far its edge stands over the top. */
const THICK = 0.07;
const BASE_HIGH = 0.08;
const LIP = 0.015;

/** How many steps its half circles are drawn in. */
const STEPS = 48;

export type Points = readonly (readonly [number, number])[];

/** Points (x, z) along the half circle `r` round the table's centre, from `from` to `to` degrees. */
function arc(r: number, from: number, to: number): [number, number][] {
	return Array.from({ length: STEPS + 1 }, (_, i) => {
		const angle = (TABLE.middle + from + ((to - from) * i) / STEPS) * DEG;
		return [TABLE.centre.x + Math.cos(angle) * r, TABLE.centre.z + Math.sin(angle) * r];
	});
}

/** A band round its curve, from `inner` to `outer` metres round its centre. */
const band = (inner: number, outer: number): Points => [
	...arc(outer, -TABLE.sweep, TABLE.sweep),
	...arc(inner, TABLE.sweep, -TABLE.sweep),
];

/**
 * The horseshoe seen from above, grown by `d` all round: its curve and its arms, square ended; or
 * the part of it from `from` to `to` degrees round its middle, an arm with it where it reaches
 * that end of the curve.
 */
export function horseshoe(
	d: number,
	from: number = -TABLE.sweep,
	to: number = TABLE.sweep,
): Points {
	const inner = TABLE.radius - TABLE.half - d;
	const outer = TABLE.radius + TABLE.half + d;
	const end = TABLE.centre.z + TABLE.arm + d;
	const { x } = TABLE.centre;
	const left = from <= -TABLE.sweep;
	const right = to >= TABLE.sweep;
	return [
		...(left ? ([[x - outer, end]] as const) : []),
		...arc(outer, from, to),
		...(right
			? ([
					[x + outer, end],
					[x + inner, end],
				] as const)
			: []),
		...arc(inner, to, from),
		...(left ? ([[x - inner, end]] as const) : []),
	];
}

/** A slab of the flat shape `points` on the ground, from `low` to `high`. */
export function slab(points: Points, low: number, high: number): THREE.ExtrudeGeometry {
	// Drawn in (x, -z), then turned flat.
	const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
	const g = new THREE.ExtrudeGeometry(shape, {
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

/** The counter: its base, its body, its stone top and the wooden edge round it. */
function buildCounter({ materials }: SceneKit, parent: THREE.Object3D): void {
	const under = TABLE.top - THICK;
	add(slab(horseshoe(0.008), 0, BASE_HIGH), materials.toon(BASE), 0, 0, 0, parent);
	add(slab(horseshoe(0), 0, under), materials.toon(BODY), 0, 0, 0, parent);
	add(slab(horseshoe(0), under, TABLE.top), materials.toon(STONE), 0, 0, 0, parent);
	// The edge, a little proud of the top and of the body, along both sides of its curve and its arms.
	const edge = materials.toon(EDGE);
	const inner = TABLE.radius - TABLE.half;
	const outer = TABLE.radius + TABLE.half;
	add(slab(band(outer - 0.07, outer + 0.02), under, TABLE.top + LIP), edge, 0, 0, 0, parent);
	add(slab(band(inner - 0.02, inner + 0.07), under, TABLE.top + LIP), edge, 0, 0, 0, parent);
	const high = THICK + LIP;
	const y = under + high / 2;
	for (const side of [-1, 1] as const) {
		const { x, z } = onArm(side, TABLE.arm / 2);
		add(box(0.09, high, TABLE.arm), edge, x + side * (TABLE.half - 0.025), y, z, parent);
		add(box(0.09, high, TABLE.arm), edge, x - side * (TABLE.half - 0.025), y, z, parent);
		const end = onArm(side, TABLE.arm - 0.025);
		add(box(2 * TABLE.half + 0.04, high, 0.09), edge, end.x, y, end.z, parent);
	}
}

/** A little clay pot on the top, with a cactus or flowers. */
function buildTablePot(
	{ materials }: SceneKit,
	parent: THREE.Object3D,
	side: -1 | 1,
	along: number,
	plant: 'cactus' | 'flowers',
): void {
	const { x, z } = onArm(side, along);
	const y = TABLE.top;
	const green = materials.toon('#3FAF6E');
	add(cyl(0.1, 0.075, 0.15, 14), materials.toon(P.terra), x, y + 0.075, z, parent);
	add(cyl(0.115, 0.115, 0.035, 14), materials.toon(shade(P.terra, 0.1)), x, y + 0.15, z, parent);
	if (plant === 'cactus') {
		add(new THREE.CapsuleGeometry(0.045, 0.13, 4, 8), green, x, y + 0.28, z, parent);
		add(sph(0.03, 8, 6), materials.toon(P.pink), x, y + 0.39, z, parent);
		return;
	}
	add(sph(0.09, 10, 8), green, x, y + 0.22, z, parent);
	for (const [dx, dz, color] of [
		[-0.05, 0.04, P.yellow],
		[0.05, 0.03, P.pink],
		[0, -0.05, P.orange],
	] as const)
		add(sph(0.035, 8, 6), materials.toon(color), x + dx, y + 0.29, z + dz, parent);
}

/** A pouf at each seat, each its own color, its button on top. */
function buildPoufs({ materials }: SceneKit, parent: THREE.Object3D): void {
	const fromLeft = [...tableOf('games').seats].sort((a, b) => a.x - b.x);
	fromLeft.forEach((seat, i) => {
		const color = POUFS[i % POUFS.length] ?? P.pink;
		const body = cyl(POUF.top, POUF.foot, POUF.high, 16);
		add(body, materials.toon(color), seat.x, POUF.high / 2, seat.z, parent);
		add(sph(0.035, 8, 6), materials.toon(shade(color, 0.25)), seat.x, POUF.high, seat.z, parent);
	});
}

/** What stands on its top: a bit of each game. */
function buildGames(kit: SceneKit, parent: THREE.Object3D): void {
	const { materials } = kit;
	// The Impostor's mask, tilted up a little toward the plaza's front, and its envelopes.
	const mask = buildMask(kit);
	mask.position.y = 0.025;
	mask.rotation.set(-Math.PI / 2 + 0.45, 0, 0.12);
	onTop(parent, mask, ON_TABLE.mask);
	for (const envelope of ON_TABLE.envelopes)
		onTop(parent, buildEnvelope(kit), envelope, envelope.turn);

	// The word games' tiles: an A and an Ñ.
	ON_TABLE.tiles.forEach((tile, i) =>
		onTop(parent, buildTile(materials, i === 0 ? GLYPHS.A : GLYPHS.N), tile, tile.turn),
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

/** Builds the table in `parent`, and the bit of each game on its top in `plain`. */
export function buildTable(kit: SceneKit, parent: THREE.Object3D, plain: THREE.Object3D): void {
	buildCounter(kit, parent);
	for (const { side, along, plant } of ON_TABLE.pots)
		buildTablePot(kit, parent, side, along, plant);
	buildPoufs(kit, parent);
	buildGames(kit, plain);
}
