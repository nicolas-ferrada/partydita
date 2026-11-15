// 21's dressing: green felt over the table's top, the deck in its middle, a hand dealt at each seat,
// one card up and one down, and stacks of chips between them.
import * as THREE from 'three';
import type { Dressing } from '../dressing/dressing';
import { TABLE } from '../layout';
import { perKit } from '../kit/perKit';
import { add } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';
import { horseshoe, slab } from '../props/table';
import { buildChips, cardDealer, type Face } from '../props/twentyOne';

/** The felt's green, and its gold trim. */
const FELT = '#1F8A5B';
const TRIM = '#F2C14E';

/** The felt, a little in from the top's edges, over the top: its trim, and the cloth within it. */
function buildFelt({ materials }: SceneKit): THREE.Group {
	const g = new THREE.Group();
	add(slab(horseshoe(-0.035), TABLE.top, TABLE.top + 0.006), materials.toon(TRIM), 0, 0, 0, g);
	add(slab(horseshoe(-0.06), TABLE.top, TABLE.top + 0.009), materials.toon(FELT), 0, 0, 0, g);
	return g;
}

/** The cards' faces, drawn once for every seat's hand. */
const dealer = perKit(({ materials }) => cardDealer(materials, new THREE.Group()));

/** The suits each seat's card up shows, in turn. */
const UP: readonly Face[] = ['hearts', 'spades', 'diamonds'];

/** A hand of two, one card up and one down, overlapping, on the felt. */
function buildHand(kit: SceneKit, seat: number): THREE.Group {
	const g = new THREE.Group();
	const deal = dealer(kit);
	deal('back', -0.05, 0.014, 0, 0.12, g);
	deal(UP[seat % UP.length] ?? 'hearts', 0.06, 0.02, 0.02, -0.14, g);
	return g;
}

/** The deck, face down, a few cards high. */
function buildDeck(kit: SceneKit): THREE.Group {
	const g = new THREE.Group();
	const deal = dealer(kit);
	for (let i = 0; i < 5; i++) deal('back', 0, 0.014 + i * 0.009, 0, 0.3 - i * 0.04, g);
	return g;
}

const felt: Dressing = {
	props: [
		{ build: buildFelt, place: { kind: 'at', x: 0, y: 0, z: 0 }, few: true },
		{ build: buildDeck, place: { kind: 'top', on: { round: 0, out: -0.15 } }, few: true },
		{ build: buildHand, place: { kind: 'seats', out: 0.12 } },
		{
			build: ({ materials }, seat) => {
				const g = new THREE.Group();
				// Not at every seat: a stack between some of them.
				if (seat % 3 === 1) g.add(buildChips(materials, 3 + (seat % 4), seat));
				g.position.y = 0.009;
				return g;
			},
			place: { kind: 'seats', out: -0.2, along: 0.28 },
		},
	],
};

export default felt;
