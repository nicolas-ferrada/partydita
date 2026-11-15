// The nine houses around the plaza: six along the back and three along the west side, each a
// painted box with its roof and what stands on it. Their facades are drawn on afterwards.
import * as THREE from 'three';
import { shade, tint } from '../kit/color';
import { noLine } from '../kit/marks';
import { INK, P } from '../kit/palette';
import { add, box, cyl, group, sph } from '../kit/shapes';
import { buildPot } from '../props/pot';
import type { SceneKit } from '../sceneKit';

type RoofDeco = 'chimney' | 'tank' | 'dish' | 'pennant' | 'cat' | 'plants';

/** A house: its facade's size in the drawings' units (centimetres), its roof, and its colors. */
export interface HouseSpec {
	readonly side: 'back' | 'west';
	readonly W: number;
	readonly H: number;
	readonly roofType: 'tile' | 'curvy' | 'flat';
	readonly roof: string;
	readonly trim: string;
	readonly wall: string;
	readonly roofDeco: readonly RoofDeco[];
	readonly flag: string;
}

/** In the order of the facade drawings. */
const HOUSES: readonly HouseSpec[] = [
	{
		side: 'back',
		W: 205,
		H: 180,
		roofType: 'tile',
		roof: '#D9653B',
		trim: '#3A86FF',
		wall: '#FFB4C8',
		roofDeco: ['chimney'],
		flag: '#06D6A0',
	},
	{
		side: 'back',
		W: 180,
		H: 158,
		roofType: 'curvy',
		roof: '#D9653B',
		trim: '#FF9F5B',
		wall: '#9BE7D6',
		roofDeco: [],
		flag: '#06D6A0',
	},
	{
		side: 'back',
		W: 230,
		H: 190,
		roofType: 'flat',
		roof: '#D9653B',
		trim: '#2EC4B6',
		wall: '#FFE08A',
		roofDeco: ['tank', 'dish'],
		flag: '#06D6A0',
	},
	{
		side: 'back',
		W: 190,
		H: 165,
		roofType: 'tile',
		roof: '#E0724A',
		trim: '#FF5DA2',
		wall: '#C9B5FF',
		roofDeco: ['cat'],
		flag: '#06D6A0',
	},
	{
		side: 'back',
		W: 225,
		H: 185,
		roofType: 'curvy',
		roof: '#D9653B',
		trim: '#7B4FD8',
		wall: '#FFB98A',
		roofDeco: [],
		flag: '#06D6A0',
	},
	{
		side: 'back',
		W: 200,
		H: 160,
		roofType: 'flat',
		roof: '#D9653B',
		trim: '#FFD166',
		wall: '#8FD8F7',
		roofDeco: ['plants', 'pennant'],
		flag: '#FF5DA2',
	},
	{
		side: 'west',
		W: 168,
		H: 140,
		roofType: 'tile',
		roof: '#E0724A',
		trim: '#B388FF',
		wall: '#B6F0A0',
		roofDeco: ['pennant'],
		flag: '#FFD166',
	},
	{
		side: 'west',
		W: 172,
		H: 150,
		roofType: 'curvy',
		roof: '#D9653B',
		trim: '#06D6A0',
		wall: '#FFD0E6',
		roofDeco: [],
		flag: '#06D6A0',
	},
	{
		side: 'west',
		W: 170,
		H: 150,
		roofType: 'flat',
		roof: '#E0724A',
		trim: '#3A86FF',
		wall: '#FFE08A',
		roofDeco: ['plants'],
		flag: '#FFD166',
	},
];

/** The houses' depth, in metres. */
export const HOUSE_DEPTH = 1.6;

/** A house as built: its spec, and where it stands. */
export interface House {
	readonly spec: HouseSpec;
	readonly matrix: THREE.Matrix4;
}

function roofDeco(
	kit: SceneKit,
	deco: RoofDeco,
	spec: HouseSpec,
	g: THREE.Object3D,
	W: number,
	topY: number,
): void {
	const { toon, basic } = kit.materials;
	if (deco === 'chimney') {
		add(box(0.24, 0.5, 0.24), toon('#B5533A'), W * 0.22, topY - 0.2, -0.3, g);
		add(box(0.3, 0.08, 0.3), toon(shade('#B5533A', 0.15)), W * 0.22, topY + 0.07, -0.3, g);
	} else if (deco === 'tank') {
		const t = group(W * 0.2, topY, -0.25, g);
		for (const [x, z] of [
			[-0.13, -0.13],
			[0.13, -0.13],
			[-0.13, 0.13],
			[0.13, 0.13],
		] as const) {
			add(box(0.04, 0.2, 0.04), toon(INK), x, 0.1, z, t);
		}
		add(cyl(0.2, 0.2, 0.36), toon(P.sky), 0, 0.38, 0, t);
		add(cyl(0.21, 0.21, 0.05), toon(tint(P.sky, 0.3)), 0, 0.58, 0, t);
	} else if (deco === 'dish') {
		const t = group(-W * 0.25, topY, 0.1, g);
		add(cyl(0.025, 0.025, 0.3, 6), toon(INK), 0, 0.15, 0, t);
		add(sph(0.2, 18, 10), toon('#E8E4F7'), 0, 0.34, 0.03, t, {
			s: [1, 1, 0.35],
			rx: -0.6,
			ry: 0.4,
		});
	} else if (deco === 'pennant') {
		const t = group(-W * 0.3, topY, 0.2, g);
		add(cyl(0.025, 0.025, 0.6, 6), toon(INK), 0, 0.3, 0, t);
		const flag = new THREE.Shape([
			new THREE.Vector2(0, 0),
			new THREE.Vector2(0.36, -0.1),
			new THREE.Vector2(0, -0.2),
		]);
		add(
			new THREE.ExtrudeGeometry(flag, { depth: 0.02, bevelEnabled: false }),
			toon(spec.flag),
			0.02,
			0.6,
			0,
			t,
		);
	} else if (deco === 'cat') {
		const t = group(W * 0.24, topY, 0, g);
		const fur = toon('#3B2A63');
		add(sph(1, 22, 16), fur, 0, 0.14, 0, t, { s: [0.14, 0.16, 0.12] });
		add(sph(0.1), fur, 0, 0.34, 0.03, t);
		for (const sx of [-1, 1]) {
			add(new THREE.ConeGeometry(0.04, 0.09, 8), fur, sx * 0.06, 0.44, 0.03, t, { rz: -sx * 0.25 });
		}
		for (const sx of [-1, 1]) {
			add(sph(0.018, 8, 6), noLine(basic('#FFD166')), sx * 0.04, 0.35, 0.12, t, { cast: false });
		}
		add(new THREE.TorusGeometry(0.12, 0.025, 6, 14, Math.PI), fur, 0.12, 0.12, -0.05, t, {
			ry: Math.PI / 2,
		});
	} else {
		const flowers = buildPot(kit, 'flowers', P.orange);
		flowers.position.set(-W * 0.2, topY, 0.2);
		flowers.scale.setScalar(0.7);
		g.add(flowers);
		const cactus = buildPot(kit, 'cactus', P.pink);
		cactus.position.set(W * 0.05, topY, 0.15);
		cactus.scale.setScalar(0.65);
		g.add(cactus);
	}
}

function buildHouse(
	kit: SceneKit,
	root: THREE.Object3D,
	spec: HouseSpec,
	cx: number,
	cz: number,
	ry: number,
): House {
	const { toon } = kit.materials;
	const D = HOUSE_DEPTH;
	const W = spec.W / 100;
	const H = spec.H / 100;
	const g = group(cx, 0, cz, root, ry);
	add(box(W, H, D), toon(spec.wall), 0, H / 2, 0, g);
	let topY: number;
	if (spec.roofType === 'tile') {
		const rh = 0.62;
		const half = D / 2 + 0.12;
		const gable = new THREE.Shape([
			new THREE.Vector2(-half, 0),
			new THREE.Vector2(half, 0),
			new THREE.Vector2(0, rh),
		]);
		const roof = new THREE.ExtrudeGeometry(gable, { depth: W + 0.24, bevelEnabled: false });
		roof.rotateY(Math.PI / 2);
		roof.translate(-(W + 0.24) / 2, H, 0);
		add(roof, toon(spec.roof), 0, 0, 0, g);
		const a = Math.atan2(rh, half);
		for (const t of [0.22, 0.47, 0.72]) {
			add(
				box(W + 0.2, 0.035, 0.07),
				toon(shade(spec.roof, 0.18)),
				0,
				H + t * rh + Math.cos(a) * 0.02,
				(1 - t) * half + Math.sin(a) * 0.02,
				g,
				{ rx: a },
			);
		}
		add(box(W + 0.32, 0.1, 0.16), toon(shade(spec.roof, 0.12)), 0, H + rh, 0, g);
		topY = H + rh;
	} else if (spec.roofType === 'flat') {
		add(box(W + 0.1, 0.1, D + 0.1), toon(spec.trim), 0, H + 0.05, 0, g);
		add(box(W - 0.1, 0.04, D - 0.1), toon(shade(spec.wall, 0.3)), 0, H + 0.11, 0, g);
		topY = H + 0.12;
	} else {
		add(box(W, 0.08, D), toon(shade(spec.wall, 0.15)), 0, H + 0.04, 0, g);
		topY = H + 0.08;
	}
	for (const deco of spec.roofDeco) roofDeco(kit, deco, spec, g, W, topY);
	g.updateMatrix();
	return { spec, matrix: g.matrix.clone() };
}

/** Where a house stands: the middle of its ground, and its turn round the vertical. */
export interface HousePlace {
	readonly spec: HouseSpec;
	readonly x: number;
	readonly z: number;
	readonly ry: number;
}

/** The back row from x = -10.25 along z = -7, then the west row along x = -11.4, facing the plaza. */
export function housePlaces(): HousePlace[] {
	const places: HousePlace[] = [];
	let x = -10.25;
	for (const spec of HOUSES.filter((house) => house.side === 'back')) {
		const W = spec.W / 100;
		places.push({ spec, x: x + W / 2, z: -7.0, ry: 0 });
		x += W + 0.14;
	}
	const west = HOUSES.filter((house) => house.side === 'west');
	[-3.75, -0.6, 2.35].forEach((z, i) => {
		const spec = west[i];
		if (spec) places.push({ spec, x: -11.4, z, ry: Math.PI / 2 });
	});
	return places;
}

export function buildHouses(kit: SceneKit, root: THREE.Object3D): House[] {
	return housePlaces().map(({ spec, x, z, ry }) => buildHouse(kit, root, spec, x, z, ry));
}
