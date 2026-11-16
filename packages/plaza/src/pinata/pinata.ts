// The piñata by the stage, a chunk of its own that the plaza fetches only once a room has one: the
// post on the stage's front edge with its arm, the piñata on its rope with its points, and the candy
// and the confetti its break sends out. It draws only with the programs the plaza has compiled
// already, the instanced toon and the ink line, so nothing compiles as it comes; and it makes all it
// draws once, as it's built, the break's pieces included, which every break sends out again.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { instancedToon } from '../kit/instancedToon';
import { dynamic } from '../kit/marks';
import { BRIGHT, P } from '../kit/palette';
import { rod, v3 } from '../kit/shapes';
import { PINATA, STAGE } from '../layout';
import { TIERS, type Tier } from '../quality/tiers';
import { createRandom } from '../random';
import type { SceneKit } from '../sceneKit';
import {
	BODY,
	burst,
	hangScale,
	isOut,
	pieceSize,
	piecePool,
	pointsLeft,
	ROPE,
	stepPieces,
	stillSway,
	swayHit,
	swayStep,
	withinReach,
	type Piece,
} from './motion';

/**
 * The piñata as the plaza draws it: hanging, with `hits` of the `of` that break it, as the room
 * counts them; or down, broken, until the next one hangs.
 */
export type PinataView =
	| { readonly hanging: true; readonly hits: number; readonly of: number }
	| { readonly hanging: false };

/** A hit that changed it, from where the hitter stands, if they're drawn. */
export interface PinataHit {
	readonly from: { readonly x: number; readonly z: number } | null;
}

export interface BuiltPinata {
	/**
	 * Draws it as `view` says, or with null, none: neither it nor its post. With `hit`, the change
	 * came from a hit: hanging, it swings away from the hitter, and drops the points the count takes;
	 * down, it bursts into candy and confetti where it hung. Without, it's drawn as it is, a new one
	 * rolling down from the arm.
	 */
	set(view: PinataView | null, hit?: PinataHit): void;
	/** Whether someone at (x, z) stands within reach of it, hanging. */
	near(x: number, z: number): boolean;
	/** Whether `ray` meets it, hanging. */
	pick(ray: THREE.Ray): boolean;
	/** Draws as `tier` does: its ink line, and how many pieces a break sends out. */
	setTier(tier: Tier): void;
}

/** Its points: six round its middle, a little downward, and one under it, the first to go. */
const POINTS: readonly (readonly [x: number, y: number, z: number, size: number])[] = [
	[0, -1, 0, 0.8],
	...[0, 3, 1, 4, 2, 5].map((i): readonly [number, number, number, number] => {
		const round = (i * Math.PI) / 3 + Math.PI / 6;
		const down = 0.17;
		return [Math.cos(round) * Math.cos(down), -Math.sin(down), Math.sin(round) * Math.cos(down), 1];
	}),
];

/** Each point's color, and its tassel's. */
const POINT_COLORS = [
	[P.lilac, P.yellow],
	[P.pink, P.yellow],
	[P.yellow, P.pink],
	[P.mint, P.orange],
	[P.sky, P.pink],
	[P.orange, P.mint],
	[P.pink, P.sky],
] as const;

/** The body's stripes, from its top down. */
const STRIPES = [P.pink, P.yellow, P.mint, P.sky, P.orange, P.pink] as const;

const POINT_LENGTH = 0.34;
const POINT_RADIUS = 0.12;

/** How many pieces a break sends out, and a point dropping, on each tier: few on the lowest. */
const PIECES: Readonly<Record<Tier, { candy: number; confetti: number; puff: number }>> = {
	high: { candy: 18, confetti: 48, puff: 4 },
	medium: { candy: 14, confetti: 36, puff: 3 },
	low: { candy: 6, confetti: 12, puff: 0 },
};
const MOST_CANDY = Math.max(...Object.values(PIECES).map(({ candy }) => candy));
const MOST_CONFETTI = Math.max(...Object.values(PIECES).map(({ confetti }) => confetti));

/** A geometry with every vertex in one color, or in the instance's color of `slot`. */
function painted(
	geometry: THREE.BufferGeometry,
	color: string | null,
	slot = -1,
): THREE.BufferGeometry {
	geometry.deleteAttribute('uv');
	const n = geometry.getAttribute('position').count;
	const c = new THREE.Color(color ?? '#ffffff');
	const colors = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
	geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
	geometry.setAttribute('aSlot', new THREE.BufferAttribute(new Float32Array(n).fill(slot), 1));
	return geometry;
}

function merged(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
	const geometry = mergeGeometries(parts);
	if (!geometry) throw new Error('The plaza could not merge the piñata');
	for (const part of parts) part.dispose();
	return geometry;
}

/** Each instance's three colors (`iCol0`–`iCol2`), the instanced toon's slots. */
function instanceColors(
	geometry: THREE.BufferGeometry,
	colors: readonly (readonly string[])[],
): void {
	for (let slot = 0; slot < 3; slot++) {
		const values = new Float32Array(colors.length * 3);
		colors.forEach((own, i) => {
			const c = new THREE.Color(own[slot] ?? own[0] ?? '#ffffff');
			values.set([c.r, c.g, c.b], i * 3);
		});
		geometry.setAttribute(`iCol${slot}`, new THREE.InstancedBufferAttribute(values, 3));
	}
}

/** The post on the deck, its arm out over the paving, and a brace between them. */
function postGeometry(): THREE.BufferGeometry {
	const { x, post, top } = PINATA;
	const pole = painted(new THREE.CylinderGeometry(0.055, 0.065, top + 0.12 - STAGE.h, 10), P.wood);
	pole.translate(x, (top + 0.12 + STAGE.h) / 2, post);
	const foot = painted(new THREE.BoxGeometry(0.34, 0.07, 0.34), P.terra);
	foot.translate(x, STAGE.h + 0.035, post);
	const reach = PINATA.z + 0.08 - post;
	const arm = painted(new THREE.BoxGeometry(0.09, 0.09, reach), P.wood);
	arm.translate(x, top + 0.045, post + reach / 2);
	const brace = painted(rod(v3(x, top - 0.55, post), v3(x, top, post + 0.55), 0.03, 6), P.wood);
	const hook = painted(new THREE.TorusGeometry(0.05, 0.014, 6, 12), P.dark);
	hook.translate(x, top - 0.04, PINATA.z);
	return merged([pole, foot, arm, brace, hook].map((g) => g.toNonIndexed()));
}

/**
 * The body, in stripes of paper round it, its middle `ROPE + BODY` under the arm, and the rope it
 * hangs by, from the arm down to it: both swing about the arm.
 */
function bodyGeometry(): THREE.BufferGeometry {
	const sphere = new THREE.SphereGeometry(BODY, 18, 12).toNonIndexed();
	// A stripe for each face, by its middle's height, so that the stripes' edges stay sharp.
	const positions = sphere.getAttribute('position');
	const colors = new Float32Array(positions.count * 3);
	const color = new THREE.Color();
	for (let face = 0; face < positions.count; face += 3) {
		const y = (positions.getY(face) + positions.getY(face + 1) + positions.getY(face + 2)) / 3;
		const band = Math.min(
			STRIPES.length - 1,
			Math.floor(((BODY - y) / (2 * BODY)) * STRIPES.length),
		);
		color.set(STRIPES[band] ?? P.pink);
		for (let k = 0; k < 3; k++) colors.set([color.r, color.g, color.b], (face + k) * 3);
	}
	painted(sphere, null);
	sphere.setAttribute('color', new THREE.BufferAttribute(colors, 3));
	sphere.translate(0, -(ROPE + BODY), 0);
	const rope = painted(
		rod(v3(0, 0, 0), v3(0, -ROPE - 0.04, 0), 0.012, 5),
		'#F4E3C1',
	).toNonIndexed();
	return merged([sphere, rope]);
}

/** A point: a cone from the body outward along +y, a tassel of paper at its tip. */
function pointGeometry(): THREE.BufferGeometry {
	const cone = painted(new THREE.ConeGeometry(POINT_RADIUS, POINT_LENGTH, 10, 1), null, 0);
	cone.translate(0, POINT_LENGTH / 2 - 0.05, 0);
	const tassel = painted(new THREE.SphereGeometry(0.05, 8, 6), null, 1);
	tassel.translate(0, POINT_LENGTH - 0.05, 0);
	return merged([cone, tassel]);
}

/** A wrapped candy, its twists of paper at either end. */
function candyGeometry(): THREE.BufferGeometry {
	const sweet = painted(new THREE.SphereGeometry(0.06, 10, 8), null, 0);
	sweet.scale(1.35, 1, 1);
	const twists = [-1, 1].map((side) => {
		const twist = painted(new THREE.ConeGeometry(0.05, 0.08, 8, 1), null, 1);
		twist.rotateZ((side * Math.PI) / 2);
		twist.translate(side * 0.1, 0, 0);
		return twist;
	});
	return merged([sweet, ...twists]);
}

/** One instanced mesh of `count`, drawn with the plaza's instanced toon, as everything it moves. */
function instanced(
	geometry: THREE.BufferGeometry,
	material: THREE.Material,
	count: number,
): THREE.InstancedMesh {
	const mesh = new THREE.InstancedMesh(geometry, material, count);
	mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
	// As the balloons, so that the same programs draw them.
	mesh.castShadow = mesh.receiveShadow = true;
	mesh.frustumCulled = false;
	return dynamic(mesh);
}

const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

/**
 * Builds the piñata into `parent`, drawn at `tier`, hidden until it's set. It moves on the plaza's
 * frames, and is freed with the plaza's scene.
 */
export function buildPinata(kit: SceneKit, parent: THREE.Object3D, tier: Tier): BuiltPinata {
	const { materials, outline, onFrame, reducedMotion } = kit;
	const material = instancedToon(materials.gradientMap);
	const root = dynamic(new THREE.Group());
	root.visible = false;
	parent.add(root);

	const post = instanced(postGeometry(), material, 1);
	instanceColors(post.geometry, [['#ffffff']]);
	post.setMatrixAt(0, new THREE.Matrix4());
	const postHull = outline.hullForInstanced(post);
	root.add(post, postHull);

	// About the arm's end: it leans, then turns about its rope.
	const swing = new THREE.Group();
	swing.position.set(PINATA.x, PINATA.top, PINATA.z);
	swing.rotation.order = 'XZY';
	root.add(swing);
	const body = instanced(bodyGeometry(), material, 1);
	instanceColors(body.geometry, [['#ffffff']]);
	body.setMatrixAt(0, new THREE.Matrix4());
	const points = instanced(pointGeometry(), material, POINTS.length);
	instanceColors(points.geometry, POINT_COLORS);
	const hulls = [postHull, outline.hullForInstanced(body), outline.hullForInstanced(points)];
	swing.add(body, points, ...hulls.slice(1));

	const middle = v3(0, -(ROPE + BODY), 0);
	const pointMatrices = POINTS.map(([x, y, z, size]) => {
		const out = v3(x, y, z).normalize();
		return new THREE.Matrix4().compose(
			middle.clone().addScaledVector(out, BODY - 0.04),
			new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), out),
			v3(size, size, size),
		);
	});

	const random = createRandom(0x9147a);
	const candies = piecePool('candy', MOST_CANDY, random);
	const flakes = piecePool('confetti', MOST_CONFETTI, random);
	const candyMesh = instanced(candyGeometry(), material, MOST_CANDY);
	instanceColors(
		candyMesh.geometry,
		candies.map((_, i) => [BRIGHT[i % BRIGHT.length] ?? P.pink, '#FFF6E5']),
	);
	const flake = painted(new THREE.BoxGeometry(0.12, 0.008, 0.075), null, 0);
	const flakeMesh = instanced(flake, material, MOST_CONFETTI);
	instanceColors(
		flakeMesh.geometry,
		flakes.map((_, i) => [BRIGHT[(i * 5) % BRIGHT.length] ?? P.pink]),
	);
	for (const [mesh, pool] of [
		[candyMesh, candies],
		[flakeMesh, flakes],
	] as const) {
		for (let i = 0; i < pool.length; i++) mesh.setMatrixAt(i, HIDDEN);
		mesh.visible = false;
		root.add(mesh);
	}

	let view: PinataView | null = null;
	let shownPoints = POINTS.length;
	let pieces = PIECES.high;
	const sway = stillSway();
	// How long since the one hanging started to, which it rolls down from the arm over.
	let hanging = 0;
	let piecesOut = false;

	const showPoints = (left: number): void => {
		shownPoints = left;
		const gone = POINTS.length - left;
		pointMatrices.forEach((matrix, i) => points.setMatrixAt(i, i < gone ? HIDDEN : matrix));
		points.instanceMatrix.needsUpdate = true;
	};
	showPoints(POINTS.length);

	/** Where on the plaza a spot of the swinging piñata is now. */
	const worldOf = (local: THREE.Vector3): THREE.Vector3 => {
		swing.updateMatrixWorld(true);
		return swing.localToWorld(local.clone());
	};

	const send = (pool: readonly Piece[], count: number, at: THREE.Vector3): void => {
		if (burst(pool, count, at, random, reducedMotion) > 0) piecesOut = true;
	};

	// Made once, as everything here, rather than on each frame a break plays.
	const at = new THREE.Vector3();
	const turn = new THREE.Quaternion();
	const axis = new THREE.Vector3();
	const size = new THREE.Vector3();
	const matrix = new THREE.Matrix4();
	const pools = [
		[candyMesh, candies],
		[flakeMesh, flakes],
	] as const;
	const placePieces = (): void => {
		for (const [mesh, pool] of pools) {
			let any = false;
			pool.forEach((piece, i) => {
				if (!isOut(piece)) {
					mesh.setMatrixAt(i, HIDDEN);
					return;
				}
				any = true;
				turn.setFromAxisAngle(axis.set(piece.ax, piece.ay, piece.az), piece.turn);
				const s = pieceSize(piece);
				mesh.setMatrixAt(
					i,
					matrix.compose(at.set(piece.x, piece.y, piece.z), turn, size.set(s, s, s)),
				);
			});
			mesh.instanceMatrix.needsUpdate = true;
			mesh.visible = any;
		}
	};

	const pose = (time: number): void => {
		// A breeze that keeps it alive, unless the player asked for less motion.
		const breeze = reducedMotion ? 0 : 0.025 * Math.sin(time * 0.9);
		swing.rotation.set(-(sway.z + breeze * 0.7), sway.turn + breeze * 2, sway.x + breeze);
		swing.scale.setScalar(hangScale(hanging));
	};

	onFrame((dt, time) => {
		if (view === null) return;
		if (view.hanging) {
			hanging += dt;
			if (!reducedMotion) swayStep(sway, dt);
			pose(time);
		}
		if (piecesOut) {
			const candiesOut = stepPieces(candies, dt);
			const flakesOut = stepPieces(flakes, dt);
			piecesOut = candiesOut || flakesOut;
			placePieces();
		}
	});

	const built: BuiltPinata = {
		set(next, hit) {
			const was = view;
			view = next;
			root.visible = next !== null;
			if (next === null) {
				for (const piece of [...candies, ...flakes]) piece.life = piece.age;
				piecesOut = false;
				placePieces();
				return;
			}
			if (!next.hanging) {
				if (hit && was?.hanging) {
					const hung = worldOf(middle);
					send(candies, pieces.candy, hung);
					if (!reducedMotion) send(flakes, pieces.confetti, hung);
					placePieces();
				}
				swing.visible = false;
				return;
			}
			if (!was?.hanging) {
				// A new one: whole, still, and rolling down from the arm, or there at once.
				Object.assign(sway, stillSway());
				hanging = reducedMotion ? Number.POSITIVE_INFINITY : 0;
				showPoints(POINTS.length);
			}
			swing.visible = true;
			const left = pointsLeft(next.hits, next.of, POINTS.length);
			if (left < shownPoints && hit && pieces.puff > 0 && !reducedMotion) {
				// A puff of confetti where each point that goes was.
				for (let i = POINTS.length - shownPoints; i < POINTS.length - left; i++) {
					const [x, y, z] = POINTS[i] ?? [0, -1, 0];
					const tip = middle.clone().addScaledVector(v3(x, y, z).normalize(), BODY + 0.2);
					send(flakes, pieces.puff, worldOf(tip));
				}
				placePieces();
			}
			if (left !== shownPoints) showPoints(left);
			if (hit && !reducedMotion) swayHit(sway, hit.from);
		},
		near(x, z) {
			return view !== null && view.hanging && withinReach(x, z);
		},
		pick(ray) {
			if (view === null || !view.hanging) return false;
			return ray.intersectsSphere(new THREE.Sphere(worldOf(middle), BODY + POINT_LENGTH * 0.8));
		},
		setTier(next) {
			pieces = PIECES[next];
			for (const hull of hulls) hull.visible = TIERS[next].outlines;
		},
	};
	built.setTier(tier);
	return built;
}
