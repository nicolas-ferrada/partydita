// The avatar's parts as geometry, in both detail sets: the body, arms, feet, eyes, pupils, cheeks,
// mouths and each accessory, each with its colors per avatar. Every part is drawn as one instanced
// mesh for all the avatars that wear it.
//
// The near set is for close framings, such as a table's strip; the far set, about a third lighter,
// for the plaza's overview, where an avatar is some 40 px across and the ink line hides the rest.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shade, tint } from '../kit/color';
import { BRIGHT, INK, P } from '../kit/palette';
import { BODY_PROFILE } from './body';
import { ACCESSORIES, hasLids, MOUTHS, mouthOf, type Accessory, type Design } from './design';
import type { Detail } from './detail';

/** Which of its avatar's frames a part moves with. */
export type Frame = 'body' | 'eyes' | 'pupils' | 'arm' | 'foot';

/** How a part is shaded: lit with its avatar's colors, or flat and unlit. */
export type Look = 'toon' | 'toonDoubleSided' | 'unlit' | 'blush';

export interface PartSpec {
	readonly key: string;
	readonly frame: Frame;
	/** Instances per avatar: two for the arms and the feet. */
	readonly perAvatar: 1 | 2;
	readonly look: Look;
	readonly outline: boolean;
	readonly castShadow: boolean;
	/** Whether the avatars wearing it draw it. */
	readonly wornBy: (design: Design) => boolean;
	/** The three colors a toon part takes from its avatar (iCol0, iCol1, iCol2). */
	readonly colors?: (design: Design) => readonly [string, string, string];
	/** The variant each avatar shows, for a part that holds several (see kit/variants.ts). */
	readonly variant?: (design: Design) => number;
	readonly geometry: (detail: Detail) => THREE.BufferGeometry;
}

/** Which of its instance's colors a vertex takes, or -1 to keep its own. */
type Slot = -1 | 0 | 1 | 2;

interface Placing {
	readonly s?: number | readonly [number, number, number];
	readonly rx?: number;
	readonly ry?: number;
	readonly rz?: number;
	readonly slot?: Slot;
	/** Its own color, which it keeps whatever its avatar's colors. */
	readonly color?: string;
	/** The variant it belongs to, or -1 to show on every instance. */
	readonly variant?: number;
}

/**
 * A piece of a part: `source` placed at (x, y, z), with only the attributes the parts share. A
 * piece with its own color keeps it; any other takes slot 0 of its avatar's colors unless told.
 */
function piece(
	source: THREE.BufferGeometry,
	x: number,
	y: number,
	z: number,
	placing: Placing = {},
): THREE.BufferGeometry {
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', source.getAttribute('position').clone());
	g.setAttribute('normal', source.getAttribute('normal').clone());
	g.setIndex(source.index ? source.index.clone() : null);
	source.dispose();
	const { s = 1, rx = 0, ry = 0, rz = 0 } = placing;
	const scale = typeof s === 'number' ? [s, s, s] : s;
	g.applyMatrix4(
		new THREE.Matrix4().compose(
			new THREE.Vector3(x, y, z),
			new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
			new THREE.Vector3(scale[0], scale[1], scale[2]),
		),
	);
	const n = g.getAttribute('position').count;
	const color = new THREE.Color(placing.color ?? '#ffffff');
	const colors = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) colors.set([color.r, color.g, color.b], i * 3);
	g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
	const slot = placing.slot ?? (placing.color ? -1 : 0);
	g.setAttribute('aSlot', new THREE.BufferAttribute(new Float32Array(n).fill(slot), 1));
	g.setAttribute(
		'aVariant',
		new THREE.BufferAttribute(new Float32Array(n).fill(placing.variant ?? -1), 1),
	);
	return g;
}

/** The pieces as one geometry, turned by `turn` if given. */
function merge(pieces: THREE.BufferGeometry[], turn?: THREE.Matrix4): THREE.BufferGeometry {
	const g = mergeGeometries(pieces);
	for (const p of pieces) p.dispose();
	if (!g) throw new Error('The plaza could not build an avatar part');
	if (turn) g.applyMatrix4(turn);
	g.computeBoundingSphere();
	return g;
}

/** The segment counts of each detail set: the near set's, then the far set's. */
const segments = (detail: Detail, near: number, far: number): number =>
	detail === 'near' ? near : far;

/** A unit sphere, the rounder for the near set. */
const roundSphere = (detail: Detail): THREE.SphereGeometry =>
	new THREE.SphereGeometry(1, segments(detail, 14, 12), segments(detail, 10, 8));
/** A unit sphere for tiny pieces, the same in both sets. */
const smallSphere = (): THREE.SphereGeometry => new THREE.SphereGeometry(1, 8, 6);
const sphere = (r: number, w: number, h: number): THREE.SphereGeometry =>
	new THREE.SphereGeometry(r, w, h);
const dome = (detail: Detail, r: number): THREE.SphereGeometry =>
	new THREE.SphereGeometry(
		r,
		segments(detail, 20, 18),
		segments(detail, 8, 7),
		0,
		Math.PI * 2,
		0,
		Math.PI / 2,
	);
const cylinder = (rt: number, rb: number, h: number, n: number): THREE.CylinderGeometry =>
	new THREE.CylinderGeometry(rt, rb, h, n);

/** The body's colors: its color, a shade of it for the feet, and its color again. */
const bodyColors = (d: Design): readonly [string, string, string] => [
	d.color,
	shade(d.color, 0.28),
	d.color,
];

interface AccessorySpec {
	readonly geometry: (detail: Detail) => THREE.BufferGeometry;
	readonly colors: (accent: string) => readonly [string, string, string];
	readonly doubleSided?: boolean;
	/**
	 * A brim that shades the face casts a shadow. Smaller accessories don't: the shadow map can't
	 * show theirs, and each caster is one more draw.
	 */
	readonly brim?: boolean;
}

/** Each accessory, in its avatar's body frame, and how its colors follow from its accent. */
const ACCESSORY: Readonly<Record<Accessory, AccessorySpec>> = {
	beanie: {
		geometry: (detail) =>
			merge([
				piece(dome(detail, 0.272), 0, 0.55, 0, { s: [1, 1.05, 1] }),
				piece(
					new THREE.TorusGeometry(0.268, 0.05, segments(detail, 6, 5), segments(detail, 24, 19)),
					0,
					0.56,
					0,
					{ rx: Math.PI / 2, slot: 1 },
				),
				piece(sphere(0.075, 10, 7), 0, 0.85, 0, { slot: 2 }),
			]),
		colors: (c) => [c, shade(c, 0.15), tint(c, 0.4)],
	},
	cap: {
		geometry: (detail) =>
			merge([
				piece(dome(detail, 0.27), 0, 0.55, 0),
				piece(
					new THREE.CylinderGeometry(0.2, 0.2, 0.025, 14, 1, false, -Math.PI / 2, Math.PI),
					0,
					0.57,
					0.2,
					{ s: [1, 1, 1.25], slot: 1 },
				),
				piece(sphere(0.03, 8, 6), 0, 0.82, 0, { slot: 2 }),
			]),
		colors: (c) => [c, shade(c, 0.12), shade(c, 0.2)],
		brim: true,
	},
	tophat: {
		geometry: (detail) =>
			merge(
				[
					piece(cylinder(0.3, 0.3, 0.03, segments(detail, 20, 18)), 0, 0.63, 0, { slot: 1 }),
					piece(cylinder(0.19, 0.2, 0.34, segments(detail, 18, 15)), 0, 0.81, 0),
					piece(cylinder(0.205, 0.205, 0.07, segments(detail, 18, 15)), 0, 0.69, 0, {
						color: P.pink,
					}),
				],
				new THREE.Matrix4().makeRotationZ(0.14),
			),
		colors: (c) => [c, shade(c, 0.1), c],
		brim: true,
	},
	straw: {
		geometry: (detail) =>
			merge([
				piece(cylinder(0.44, 0.44, 0.03, 24), 0, 0.62, 0),
				piece(dome(detail, 0.21), 0, 0.62, 0, { s: [1, 1.05, 1], slot: 1 }),
				piece(
					new THREE.TorusGeometry(0.208, 0.032, segments(detail, 6, 5), segments(detail, 20, 16)),
					0,
					0.655,
					0,
					{ rx: Math.PI / 2, color: P.pink },
				),
			]),
		colors: (c) => [c, tint(c, 0.08), c],
		brim: true,
	},
	headphones: {
		geometry: () =>
			merge([
				piece(new THREE.TorusGeometry(0.315, 0.034, 6, 16, Math.PI), 0, 0.45, 0),
				...[-1, 1].map((sx) =>
					piece(cylinder(0.095, 0.095, 0.09, 12), sx * 0.32, 0.45, 0, { rz: Math.PI / 2 }),
				),
			]),
		colors: (c) => [c, c, c],
	},
	scarf: {
		geometry: (detail) =>
			merge([
				piece(
					new THREE.TorusGeometry(0.3, 0.058, segments(detail, 6, 5), segments(detail, 24, 19)),
					0,
					0.2,
					0,
					{ rx: Math.PI / 2 },
				),
				piece(new THREE.BoxGeometry(0.1, 0.24, 0.05), 0.13, 0.09, 0.3, { rz: 0.2, slot: 1 }),
			]),
		colors: (c) => [c, shade(c, 0.08), c],
	},
	bow: {
		geometry: (detail) =>
			merge([
				piece(roundSphere(detail), 0.09, 0.66, 0.15, { s: [0.1, 0.065, 0.05], rz: 0.5 }),
				piece(roundSphere(detail), 0.24, 0.62, 0.13, { s: [0.1, 0.065, 0.05], rz: -0.5 }),
				piece(sphere(0.04, 8, 6), 0.165, 0.64, 0.16, { slot: 1 }),
			]),
		colors: (c) => [c, shade(c, 0.12), c],
	},
	flower: {
		geometry: () =>
			merge([
				...Array.from({ length: 5 }, (_, i) => {
					const t = (i / 5) * Math.PI * 2;
					return piece(
						sphere(0.045, 7, 5),
						-0.19 + Math.cos(t) * 0.055,
						0.6 + Math.sin(t) * 0.055,
						0.17,
					);
				}),
				piece(sphere(0.035, 10, 8), -0.19, 0.6, 0.2, { color: P.yellow }),
			]),
		colors: (c) => [c, c, c],
	},
	glasses: {
		geometry: (detail) =>
			merge([
				...[-1, 1].map((sx) =>
					piece(
						new THREE.TorusGeometry(0.105, 0.016, segments(detail, 5, 4), segments(detail, 18, 12)),
						sx * 0.115,
						0.43,
						0.31,
						{ color: INK },
					),
				),
				piece(new THREE.BoxGeometry(0.04, 0.016, 0.016), 0, 0.44, 0.32, { color: INK }),
			]),
		colors: (c) => [c, c, c],
	},
	crown: {
		geometry: () => {
			const gold = '#FFDB70';
			const pieces = [
				piece(new THREE.CylinderGeometry(0.17, 0.155, 0.13, 5, 1, true), 0, 0.75, 0, {
					color: gold,
				}),
			];
			for (let i = 0; i < 5; i++) {
				const t = (i / 5) * Math.PI * 2 + Math.PI / 2;
				pieces.push(
					piece(
						new THREE.ConeGeometry(0.04, 0.11, 8),
						Math.cos(t) * 0.165,
						0.865,
						Math.sin(t) * 0.165,
						{ color: gold },
					),
					piece(sphere(0.022, 8, 6), Math.cos(t) * 0.17, 0.75, Math.sin(t) * 0.17, {
						color: BRIGHT[i % BRIGHT.length] ?? P.pink,
					}),
				);
			}
			return merge(pieces);
		},
		colors: (c) => [c, c, c],
		// Its band is open, and seen from above its inside shows.
		doubleSided: true,
	},
};

/** Where each arm hangs from, and each foot stands, in the body's frame: the right one's x. */
export const JOINTS = { arm: [0.27, 0.36, 0], foot: [0.13, 0.05, 0.07], eyes: 0.43 } as const;

const all = (): boolean => true;

/** Every part an avatar can have, in the order they draw. */
export const PARTS: readonly PartSpec[] = [
	{
		key: 'body',
		frame: 'body',
		perAvatar: 1,
		look: 'toon',
		outline: true,
		castShadow: true,
		wornBy: all,
		colors: bodyColors,
		geometry: (detail) =>
			merge([
				piece(
					new THREE.LatheGeometry(
						BODY_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)),
						segments(detail, 28, 20),
					),
					0,
					0,
					0,
				),
			]),
	},
	{
		key: 'arm',
		frame: 'arm',
		perAvatar: 2,
		look: 'toon',
		outline: true,
		castShadow: true,
		wornBy: all,
		colors: bodyColors,
		geometry: (detail) =>
			merge([
				piece(
					new THREE.CapsuleGeometry(0.068, 0.12, segments(detail, 4, 3), segments(detail, 10, 8)),
					0,
					-0.11,
					0,
				),
			]),
	},
	{
		key: 'foot',
		frame: 'foot',
		perAvatar: 2,
		look: 'toon',
		outline: true,
		// Under the body, whose shadow covers theirs.
		castShadow: false,
		wornBy: all,
		colors: bodyColors,
		geometry: (detail) =>
			merge([piece(roundSphere(detail), 0, 0, 0, { s: [0.11, 0.065, 0.14], slot: 1 })]),
	},
	{
		// The eye whites, and the heavy lids of a suspicious mood as the variant 1.
		key: 'eyes',
		frame: 'eyes',
		perAvatar: 1,
		look: 'toon',
		outline: true,
		castShadow: false,
		wornBy: all,
		colors: bodyColors,
		variant: (d) => (hasLids(d.mood) ? 1 : 0),
		geometry: (detail) =>
			merge(
				[-1, 1].flatMap((sx) => [
					piece(roundSphere(detail), sx * 0.115, 0, 0.245, {
						s: [0.095, 0.115, 0.06],
						color: '#ffffff',
					}),
					piece(
						new THREE.SphereGeometry(
							1,
							segments(detail, 14, 12),
							segments(detail, 6, 5),
							0,
							Math.PI * 2,
							0,
							Math.PI / 2,
						),
						sx * 0.115,
						-0.005,
						0.25,
						{ s: [0.102, 0.122, 0.068], rx: 0.35, variant: 1 },
					),
				]),
			),
	},
	{
		key: 'pupils',
		frame: 'pupils',
		perAvatar: 1,
		look: 'unlit',
		outline: false,
		castShadow: false,
		wornBy: all,
		geometry: (detail) =>
			merge(
				[-1, 1].flatMap((sx) => [
					piece(
						sphere(0.06, segments(detail, 10, 8), segments(detail, 8, 6)),
						sx * 0.115,
						-0.01,
						0.29,
						{ s: [1, 1, 0.5], color: INK },
					),
					piece(sphere(0.022, 6, 4), sx * 0.115 - 0.02, 0.03, 0.335, { color: '#ffffff' }),
				]),
			),
	},
	{
		key: 'cheeks',
		frame: 'body',
		perAvatar: 1,
		look: 'blush',
		outline: false,
		castShadow: false,
		wornBy: all,
		geometry: () =>
			merge(
				[-1, 1].map((sx) =>
					piece(smallSphere(), sx * 0.215, 0.31, 0.205, {
						s: [0.055, 0.032, 0.02],
						ry: sx * 0.8,
						color: P.pink,
					}),
				),
			),
	},
	{
		// Every mouth, one variant per mouth, in the order of MOUTHS.
		key: 'mouth',
		frame: 'body',
		perAvatar: 1,
		look: 'unlit',
		outline: false,
		castShadow: false,
		wornBy: all,
		variant: (d) => MOUTHS.indexOf(mouthOf(d.mood)),
		geometry: (detail) => {
			const v = (mouth: (typeof MOUTHS)[number]): number => MOUTHS.indexOf(mouth);
			return merge([
				piece(new THREE.TorusGeometry(0.052, 0.012, 6, 14, Math.PI), 0, 0.335, 0.296, {
					rz: Math.PI,
					color: INK,
					variant: v('smile'),
				}),
				piece(smallSphere(), 0, 0.3, 0.305, { s: [0.04, 0.05, 0.02], color: INK, variant: v('o') }),
				piece(
					new THREE.CircleGeometry(0.065, segments(detail, 18, 12), Math.PI, Math.PI),
					0,
					0.33,
					0.318,
					{ color: INK, variant: v('grin') },
				),
				piece(smallSphere(), 0, 0.29, 0.316, {
					s: [0.03, 0.018, 0.01],
					color: '#FF7FA8',
					variant: v('grin'),
				}),
				piece(new THREE.BoxGeometry(0.09, 0.014, 0.01), 0, 0.31, 0.3, {
					rz: -0.12,
					color: INK,
					variant: v('flat'),
				}),
			]);
		},
	},
	...ACCESSORIES.map((accessory): PartSpec => ({
		key: accessory,
		frame: 'body',
		perAvatar: 1,
		look: ACCESSORY[accessory].doubleSided ? 'toonDoubleSided' : 'toon',
		outline: true,
		castShadow: ACCESSORY[accessory].brim === true,
		wornBy: (d) => d.accessory === accessory,
		colors: (d) => ACCESSORY[accessory].colors(d.accent),
		geometry: (detail) => ACCESSORY[accessory].geometry(detail),
	})),
];
