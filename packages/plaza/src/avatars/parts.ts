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
import { PIECE_COLORS } from './pieces';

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

/** `pieces` as one, leant `lean` about their own z, tipped `tip` about their own x, then turned. */
const placed = (
	pieces: THREE.BufferGeometry[],
	at: THREE.Vector3,
	turn: number,
	tip = 0,
	lean = 0,
): THREE.BufferGeometry =>
	merge(
		pieces,
		new THREE.Matrix4()
			.makeRotationFromEuler(new THREE.Euler(tip, turn, lean, 'YXZ'))
			.setPosition(at),
	);

/** The radius of a round surface, such as a crown or the body, at each height. */
type Round = (y: number) => number;

/** An ellipsoid's radius at each height: around `y`, `across` wide and `up` tall from there. */
const ellipsoid =
	(y: number, across: number, up: number): Round =>
	(at) =>
		across * Math.sqrt(Math.max(0, 1 - ((at - y) / up) ** 2));

/** The body's radius at each height, as its outline gives it. */
const bodyRadius: Round = (y) => {
	let below = BODY_PROFILE[0] ?? [0, 0];
	for (const point of BODY_PROFILE) {
		const [r, h] = point;
		if (h >= y) {
			const [r0, h0] = below;
			return h === h0 ? r : r0 + ((r - r0) * (y - h0)) / (h - h0);
		}
		below = point;
	}
	return 0;
};

/** How far a round surface faces up at height `y`, in radians. */
const tiltOf = (round: Round, y: number): number =>
	Math.atan2(round(y - 0.005) - round(y + 0.005), 0.01);

/** How far a stripe lies off its surface, so that none of the surface's facets shows through it. */
const LIFT = 0.004;

/**
 * A stripe `width` tall round the surface `round` at height `y`, laid on it, which shows no ink line
 * of its own: an open cylinder bent onto the surface. With `zig`, it zigzags that far up and down,
 * `teeth` times round; plain, `teeth` only says how round it is.
 */
function stripe(
	round: Round,
	y: number,
	width: number,
	teeth: number,
	zig: number,
	placing: Placing = {},
): THREE.BufferGeometry {
	const columns = teeth * 2;
	const g = new THREE.CylinderGeometry(1, 1, 1, columns, 1, true);
	const position = g.getAttribute('position');
	const normal = g.getAttribute('normal');
	const n = new THREE.Vector3();
	for (let i = 0; i < position.count; i++) {
		const column = i % (columns + 1);
		const angle = (column / columns) * Math.PI * 2;
		const at = y + position.getY(i) * width + (column % 2 === 0 ? zig : -zig);
		const r = round(at) + LIFT;
		position.setXYZ(i, Math.sin(angle) * r, at, Math.cos(angle) * r);
		n.set(Math.sin(angle), Math.tan(tiltOf(round, at)), Math.cos(angle)).normalize();
		normal.setXYZ(i, n.x, n.y, n.z);
	}
	return piece(g, 0, 0, 0, placing);
}

/**
 * A point `out` off the head, on a ring round it at `angle` from the front toward its left: at
 * height `y` at its sides, `rise` higher at the front and as much lower at the back, as a crown of
 * flowers or leaves sits.
 */
function aroundHead(angle: number, y: number, rise: number, out: number): THREE.Vector3 {
	const at = y + rise * Math.cos(angle);
	const r = bodyRadius(at) + out;
	return new THREE.Vector3(Math.sin(angle) * r, at, Math.cos(angle) * r);
}

/** The way out of the head at a point round it, at `angle` from the front: its surface's normal. */
const outOfHead = (angle: number, y: number): THREE.Vector3 => {
	const tilt = tiltOf(bodyRadius, y);
	return new THREE.Vector3(
		Math.sin(angle) * Math.cos(tilt),
		Math.sin(tilt),
		Math.cos(angle) * Math.cos(tilt),
	);
};

/** How a piece that stands `length` tall curls over toward +x, its tip turned `curl` radians. */
interface Curl {
	readonly length: number;
	readonly curl: number;
}

/**
 * Where a curled piece's middle is at height `h` of it upright, and how far it's turned there: more
 * the higher, as a soft hat's tip flops over. Past either end, it goes on straight.
 */
function curlAt({ length, curl }: Curl, h: number): { x: number; y: number; turn: number } {
	const steps = 48;
	const u = Math.min(Math.max(h / length, 0), 1);
	let x = 0;
	let y = 0;
	const step = (length * u) / steps;
	for (let k = 0; k < steps; k++) {
		const turn = curl * (((k + 0.5) / steps) * u) ** 1.5;
		x += Math.sin(turn) * step;
		y += Math.cos(turn) * step;
	}
	const turn = curl * u ** 1.5;
	const past = h - length * u;
	return { x: x + Math.sin(turn) * past, y: y + Math.cos(turn) * past, turn };
}

/** `g`, standing upright on y = 0, curled: each slice of it moved and turned with its middle. */
function curled(g: THREE.BufferGeometry, curl: Curl): THREE.BufferGeometry {
	const position = g.getAttribute('position');
	const normal = g.getAttribute('normal');
	for (let i = 0; i < position.count; i++) {
		const across = position.getX(i);
		const { x, y, turn } = curlAt(curl, position.getY(i));
		const c = Math.cos(turn);
		const s = Math.sin(turn);
		position.setXY(i, x + across * c, y - across * s);
		const nx = normal.getX(i);
		const ny = normal.getY(i);
		normal.setXY(i, nx * c + ny * s, ny * c - nx * s);
	}
	g.computeBoundingSphere();
	return g;
}

/** A spike of `length` and `radius` at its foot, from `from` toward `way`. */
function spike(
	from: THREE.Vector3,
	way: THREE.Vector3,
	length: number,
	radius: number,
	color: string,
): THREE.BufferGeometry {
	const toward = way.clone().normalize();
	return merge(
		[piece(new THREE.ConeGeometry(radius, length, 10), 0, length / 2, 0, { color })],
		new THREE.Matrix4()
			.makeRotationFromQuaternion(
				new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), toward),
			)
			.setPosition(from),
	);
}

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
					),
				),
				piece(new THREE.BoxGeometry(0.04, 0.016, 0.016), 0, 0.44, 0.32),
			]),
		colors: (c) => [c, c, c],
	},
	crown: {
		geometry: () => {
			const pieces = [piece(new THREE.CylinderGeometry(0.17, 0.155, 0.13, 5, 1, true), 0, 0.75, 0)];
			for (let i = 0; i < 5; i++) {
				const t = (i / 5) * Math.PI * 2 + Math.PI / 2;
				pieces.push(
					piece(
						new THREE.ConeGeometry(0.04, 0.11, 8),
						Math.cos(t) * 0.165,
						0.865,
						Math.sin(t) * 0.165,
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
	party: {
		geometry: (detail) => {
			const [foot, tip, wide] = [0.667, 0.948, 0.154];
			// A dot of confetti on the cone's front, at x across and y up, and one opposite it behind.
			const dots = (x: number, y: number, color: string, r = 0.02): THREE.BufferGeometry[] => {
				const z = Math.sqrt(Math.max(0, ((wide * (tip - y)) / (tip - foot)) ** 2 - x * x)) - 0.008;
				const dot = (): THREE.SphereGeometry =>
					sphere(r, segments(detail, 8, 6), segments(detail, 6, 4));
				return [piece(dot(), x, y, z, { color }), piece(dot(), -x, y, -z, { color })];
			};
			return merge([
				piece(cylinder(0, wide, tip - foot, segments(detail, 18, 14)), 0, (foot + tip) / 2, 0),
				...dots(-0.058, 0.741, P.pink),
				...dots(0.042, 0.809, P.yellow),
				...dots(0.075, 0.708, P.yellow),
				...dots(-0.008, 0.863, '#ffffff', 0.017),
				piece(sphere(0.042, 10, 8), 0, tip, 0, { color: P.yellow }),
			]);
		},
		colors: (c) => [c, c, c],
	},
	cat: {
		geometry: () =>
			merge(
				[-1, 1].map((side) =>
					placed(
						[
							// A three-sided pyramid, flat, with one face to the front.
							piece(new THREE.ConeGeometry(0.136, 0.23, 3, 1, false, Math.PI / 3), 0, 0.115, 0, {
								s: [1, 1, 0.35],
							}),
							// The inside, on that face, which leans back as it rises.
							piece(new THREE.CircleGeometry(0.062, 3, Math.PI / 2), 0, 0.066, 0.021, {
								rx: -0.103,
								color: PIECE_COLORS.catEar,
							}),
						],
						new THREE.Vector3(side * 0.158, 0.621, 0.02),
						side * 0.2,
						0,
						-side * 0.29,
					),
				),
			),
		colors: (c) => [c, c, c],
	},
	chullo: {
		geometry: (detail) => {
			const crown = ellipsoid(0.542, 0.272, 0.292);
			// An ear flap, its tie and its tassel, hanging down the side and following the body out.
			const flap = (side: number): THREE.BufferGeometry => {
				const angle = side * 1.05;
				return placed(
					[
						piece(roundSphere(detail), 0, 0, 0, { s: [0.048, 0.125, 0.022] }),
						piece(cylinder(0.007, 0.007, 0.07, 5), 0, -0.155, 0, { color: INK }),
						piece(sphere(0.028, 8, 6), 0, -0.205, 0, { color: P.yellow }),
					],
					new THREE.Vector3(Math.sin(angle) * 0.3, 0.45, Math.cos(angle) * 0.3),
					angle,
					-0.24,
				);
			};
			return merge([
				piece(dome(detail, 0.272), 0, 0.542, 0, { s: [1, 1.073, 1] }),
				flap(-1),
				flap(1),
				stripe(crown, 0.633, 0.024, 16, 0.025, { color: '#ffffff' }),
				stripe(crown, 0.737, 0.024, 12, 0.017, { color: P.yellow }),
				piece(sphere(0.058, 10, 8), 0, 0.86, 0, { color: P.mint }),
			]);
		},
		colors: (c) => [c, c, c],
	},
	flowers: {
		geometry: (detail) => {
			const [y, rise] = [0.583, 0.083];
			const band = Array.from({ length: 24 }, (_, i) =>
				aroundHead((i / 24) * Math.PI * 2, y, rise, 0.016),
			);
			const pieces = [
				piece(
					new THREE.TubeGeometry(
						new THREE.CatmullRomCurve3(band, true),
						segments(detail, 48, 32),
						0.018,
						segments(detail, 6, 4),
						true,
					),
					0,
					0,
					0,
					{ color: P.teal },
				),
			];
			// Twelve flowers round it, from the front's left: the accent's, then a white one, then a lilac.
			for (let k = 0; k < 12; k++) {
				const angle = ((k * 30 - 75) * Math.PI) / 180;
				const at = aroundHead(angle, y, rise, 0.03);
				const own = [undefined, '#ffffff', P.lilac][k % 3];
				pieces.push(
					placed(
						[
							piece(sphere(1, segments(detail, 10, 8), segments(detail, 7, 5)), 0, 0, 0, {
								s: [0.05, 0.05, 0.02],
								...(own ? { color: own } : {}),
							}),
							piece(sphere(0.019, 6, 4), 0, 0, 0.016, { color: P.yellow }),
						],
						at,
						angle,
						-tiltOf(bodyRadius, at.y),
					),
				);
			}
			return merge(pieces);
		},
		colors: (c) => [c, c, c],
	},
	vueltiao: {
		geometry: (detail) => {
			const { cane } = PIECE_COLORS;
			const round = segments(detail, 28, 20);
			// The crown narrows from the brim up.
			const crown: Round = (y) => 0.2 - (0.032 * (y - 0.634)) / 0.27;
			const ring = (r: number): THREE.BufferGeometry =>
				piece(new THREE.RingGeometry(r - 0.007, r + 0.007, round), 0, 0.636, 0, {
					rx: -Math.PI / 2,
					color: INK,
				});
			return merge([
				piece(cylinder(0.417, 0.417, 0.028, round), 0, 0.62, 0, { color: cane }),
				ring(0.35),
				ring(0.283),
				piece(cylinder(0.168, 0.2, 0.27, segments(detail, 20, 16)), 0, 0.769, 0, { color: cane }),
				piece(dome(detail, 0.168), 0, 0.904, 0, { s: [1, 0.2, 1], color: cane }),
				stripe(crown, 0.8, 0.012, 20, 0.0167, { color: INK }),
				stripe(crown, 0.742, 0.016, 20, 0, { color: INK }),
				stripe(crown, 0.675, 0.012, 20, 0.0167, { color: INK }),
			]);
		},
		colors: (c) => [c, c, c],
		brim: true,
	},
	pinata: {
		geometry: (detail) => {
			const middle = new THREE.Vector3(0, 0.79, 0);
			const radius = 0.118;
			const ball = ellipsoid(middle.y, radius, radius);
			const side = (x: number, z: number): THREE.Vector3 => new THREE.Vector3(x, 0.423, z);
			return merge([
				piece(cylinder(0.14, 0.15, 0.035, segments(detail, 16, 12)), 0, 0.665, 0, {
					color: P.lilac,
				}),
				piece(roundSphere(detail), middle.x, middle.y, middle.z, { s: radius }),
				stripe(ball, middle.y + 0.04, 0.02, 12, 0, { color: '#ffffff' }),
				stripe(ball, middle.y - 0.02, 0.02, 12, 0, { color: P.yellow }),
				spike(middle.clone().setY(0.855), new THREE.Vector3(0, 1, 0), 0.135, 0.07, P.yellow),
				spike(middle.clone().setX(-0.07), side(-0.906, 0), 0.24, 0.06, P.sky),
				spike(middle.clone().setX(0.07), side(0.906, 0), 0.24, 0.06, P.mint),
				spike(middle.clone().setZ(-0.07), side(0, -0.906), 0.24, 0.06, P.orange),
			]);
		},
		colors: (c) => [c, c, c],
	},
	detective: {
		geometry: (detail) => {
			const { tweed } = PIECE_COLORS;
			const [line, dark] = [shade(tweed, 0.3), shade(tweed, 0.15)];
			const cap = ellipsoid(0.55, 0.267, 0.283);
			// The weave's lines up the cap, every 30° from 15° off its front.
			const seams = Array.from({ length: 12 }, (_, k) => {
				const angle = ((k * 30 + 15) * Math.PI) / 180;
				const wide = 0.045;
				return piece(
					new THREE.SphereGeometry(
						1 + LIFT / 0.267,
						1,
						segments(detail, 6, 4),
						angle + Math.PI / 2 - wide / 2,
						wide,
						0.3,
						Math.PI / 2 - 0.3,
					),
					0,
					0.55,
					0,
					{ s: [0.267, 0.283, 0.267], color: line },
				);
			});
			// A peak, front or back, tipped down.
			const peak = (way: 1 | -1): THREE.BufferGeometry =>
				piece(
					new THREE.CylinderGeometry(
						0.19,
						0.19,
						0.02,
						12,
						1,
						false,
						way === 1 ? -Math.PI / 2 : Math.PI / 2,
						Math.PI,
					),
					0,
					0.548,
					way * 0.16,
					{ s: [1, 1, 0.85], rx: way * 0.32, color: dark },
				);
			return merge([
				piece(dome(detail, 0.267), 0, 0.55, 0, { s: [1, 1.06, 1], color: tweed }),
				...seams,
				stripe(cap, 0.65, 0.01, 12, 0, { color: line }),
				stripe(cap, 0.735, 0.01, 12, 0, { color: line }),
				peak(1),
				peak(-1),
				...[-1, 1].map((x) => piece(sphere(0.028, 8, 6), x * 0.035, 0.826, 0, { color: dark })),
			]);
		},
		colors: (c) => [c, c, c],
	},
	wizard: {
		geometry: (detail) => {
			const { wizard } = PIECE_COLORS;
			const cone = { length: 0.38, curl: 0.7 };
			const wide = 0.183;
			const round: Round = (y) => wide * (1 - y / cone.length);
			// A star on the cone, `y` up it and turned `angle` from its front.
			const star = (y: number, angle: number, size: number): THREE.BufferGeometry => {
				const r = round(y) + 0.004;
				return piece(sphere(1, 4, 2), Math.sin(angle) * r, y, Math.cos(angle) * r, {
					s: [size * 0.75, size, size * 0.3],
					ry: angle,
					color: P.yellow,
				});
			};
			const hat = curled(
				merge([
					piece(
						new THREE.ConeGeometry(
							wide,
							cone.length,
							segments(detail, 18, 14),
							segments(detail, 8, 6),
						),
						0,
						cone.length / 2,
						0,
						{ color: wizard },
					),
					stripe(round, 0.022, 0.024, 12, 0),
					star(0.151, 0, 0.05),
					star(0.077, 0.64, 0.036),
				]),
				cone,
			);
			hat.translate(0, 0.625, 0);
			return merge([
				piece(cylinder(0.333, 0.333, 0.025, segments(detail, 24, 18)), 0, 0.617, 0, {
					color: wizard,
				}),
				hat,
			]);
		},
		colors: (c) => [c, c, c],
		brim: true,
	},
	grad: {
		geometry: (detail) => {
			// The tassel's cord runs from the button to near the board's right corner, and hangs there.
			const [top, x, z] = [0.776, 0.3, 0.018];
			const across = Math.hypot(x, z);
			return merge([
				piece(cylinder(0.205, 0.22, 0.14, segments(detail, 18, 14)), 0, 0.68, 0, { slot: 1 }),
				piece(new THREE.BoxGeometry(0.45, 0.024, 0.45), 0, 0.762, 0, { ry: Math.PI / 4 }),
				piece(sphere(0.022, 8, 6), 0, top, 0, { color: P.yellow }),
				piece(cylinder(0.006, 0.006, across, 5), x / 2, top, z / 2, {
					rz: -Math.PI / 2,
					ry: -Math.atan2(z, x),
					color: P.yellow,
				}),
				piece(cylinder(0.006, 0.006, top - 0.62, 5), x, (top + 0.62) / 2, z, { color: P.yellow }),
				piece(new THREE.ConeGeometry(0.024, 0.07, 8), x, 0.585, z, {
					rx: Math.PI,
					color: P.yellow,
				}),
			]);
		},
		colors: (c) => [c, shade(c, 0.12), c],
	},
	laurel: {
		geometry: (detail) => {
			const [y, rise, out] = [0.56, 0.11, 0.02];
			const pieces: THREE.BufferGeometry[] = [];
			for (const side of [-1, 1]) {
				// A branch from the back round to the front, where the two leave a gap.
				const stem = Array.from({ length: 13 }, (_, i) =>
					aroundHead(side * (0.2 + (i / 12) * (Math.PI - 0.2)), y, rise, out),
				);
				pieces.push(
					piece(
						new THREE.TubeGeometry(
							new THREE.CatmullRomCurve3(stem),
							segments(detail, 24, 16),
							0.011,
							4,
						),
						0,
						0,
						0,
						{ slot: 1 },
					),
				);
				// Its leaves, standing out from the head and facing out, as a wreath's: pointing along the
				// stem to the front, one over it and the next under it.
				for (let k = 0; k < 8; k++) {
					const angle = side * (0.32 + k * 0.355);
					const at = aroundHead(angle, y, rise, out + 0.012);
					const facing = outOfHead(angle, at.y);
					facing.setY(facing.y * 0.4).normalize();
					const front = aroundHead(angle - side * 0.01, y, rise, out)
						.sub(aroundHead(angle + side * 0.01, y, rise, out))
						.normalize();
					const up = new THREE.Vector3().crossVectors(front, facing).multiplyScalar(side);
					const over = k % 2 === 0 ? 1 : -1;
					const along = front
						.clone()
						.multiplyScalar(Math.cos(0.45))
						.addScaledVector(up, over * Math.sin(0.45));
					const length = along.addScaledVector(facing, -along.dot(facing)).normalize();
					pieces.push(
						merge(
							[
								piece(sphere(1, segments(detail, 10, 8), segments(detail, 7, 5)), 0, 0, 0, {
									s: [0.028, 0.06, 0.012],
								}),
							],
							new THREE.Matrix4()
								.makeBasis(new THREE.Vector3().crossVectors(length, facing), length, facing)
								.setPosition(at.addScaledVector(up, over * 0.02)),
						),
					);
				}
			}
			return merge(pieces);
		},
		colors: (c) => [c, shade(c, 0.3), c],
	},
	santa: {
		geometry: (detail) => {
			const { holiday } = PIECE_COLORS;
			const foot = 0.585;
			const cone = { length: 0.55, curl: 3.2 };
			const hat = curled(
				merge([
					piece(
						new THREE.ConeGeometry(
							0.245,
							cone.length,
							segments(detail, 20, 16),
							segments(detail, 12, 9),
						),
						0,
						cone.length / 2,
						0,
						{ color: holiday },
					),
				]),
				cone,
			);
			hat.translate(0, foot, 0);
			const tip = curlAt(cone, cone.length);
			return merge([
				hat,
				piece(
					new THREE.TorusGeometry(0.237, 0.048, segments(detail, 8, 6), segments(detail, 28, 22)),
					0,
					foot,
					0,
					{ rx: Math.PI / 2, color: '#ffffff' },
				),
				piece(sphere(0.05, 12, 9), tip.x, foot + tip.y, 0, { color: '#ffffff' }),
			]);
		},
		colors: (c) => [c, c, c],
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
