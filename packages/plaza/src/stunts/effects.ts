// What the stunts draw besides their characters: the stars round a dizzy one's head, the flash and
// the puffs of smoke of one scorched, the balloon one floats by, the spring that pops out of a pouf
// and launches one, and the water it splashes up out of the fountain, shakes off, and drips running
// back, with a short trail of drips on the ground; and the spotlight on one alone with the
// crickets, and the tumbleweed that rolls past before them. Each is one instanced mesh, drawn with
// the programs the plaza has compiled already, the instanced toon and the ink line, or for the
// flash, the avatars' own unlit one, made once with room for a whole table's, and hidden while it
// has nothing to draw; but the spotlights, each a mesh of its own, since no instanced program draws
// light added to what's behind it, drawn with the one the street lamps' glows are. The lowest tier
// draws no water and less smoke. With less motion, nothing flies, flashes, springs, rolls or
// circles: the stars, the balloon and the spotlight hold still.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BODY_PROFILE, SCALE } from '../avatars/body';
import type { Pose } from '../avatars/pose';
import { backFaces } from '../kit/backFaces';
import { instancedToon } from '../kit/instancedToon';
import { dynamic } from '../kit/marks';
import { INK, P } from '../kit/palette';
import { BASIN, POUF, TABLE } from '../layout';
import { TIERS, type Tier } from '../quality/tiers';
import type { SceneKit } from '../sceneKit';
import { tableOf, TABLES } from '../tables';
import {
	CRICKETS,
	dizziness,
	easeOut,
	FLOATED,
	LAUNCH,
	launchTimes,
	landing,
	onBody,
	SCORCHED,
	smooth,
	SPRING,
	stuntLength,
	type Place,
	type Spot3,
} from './motion';
import type { PlayingStunt } from './play';
import { alongRoute, routeLength } from './route';

const TAU = Math.PI * 2;
const mix = (a: number, b: number, w: number): number => a + (b - a) * w;

/** How many characters' worth of each the effects hold at once: a whole table's. */
const MOST = tableOf('games').seats.length;

/** How high the top of a character's head is over its feet, in metres. */
const HEAD_TOP = (BODY_PROFILE.at(-1)?.[1] ?? 0.712) * SCALE;

/** The stars round a dizzy head: how many, how far out, over it, and how fast they go round. */
const STARS = { count: 3, out: 0.3, over: 0.14, turns: 1.4, size: 0.1 } as const;

/** A scorched one's puffs of smoke: when the first rises, how far apart, and how long each lasts. */
const SMOKE = { first: 0.08, apart: 0.13, life: 0.9, rise: 0.65 } as const;
/** How many puffs rise on each tier: fewer on the lowest. */
const PUFFS: Readonly<Record<Tier, number>> = { high: 4, medium: 4, low: 2 };

/**
 * The flash a scorched one is struck by: how long it lasts, how big it grows, how high over their
 * feet it bursts and how far before their face, toward the camera, all in metres but its length.
 */
const FLASH = { length: 0.2, size: 0.55, up: 0.6, out: 0.7 } as const;

/** The balloon: how long its string is, in metres, and where its hand holds it. */
const STRING = 0.5;
const HAND = { up: 0.74, ahead: 0.05, side: 0.53 } as const;

/**
 * The water a launch into the fountain splashes up, and a wet one shakes off on the rim: how many
 * drops, how long each flies, in seconds, and how fast, in metres a second.
 */
const SPLASH = { drops: 10, life: 0.9, out: 1.2, up: 2.8 } as const;
const SPRAY = { drops: 8, life: 0.4, out: 2.2, up: 1.2 } as const;
/** How many launches into the fountain at once splash: more land with the splashes they share. */
const SPLASHES = 4;
const GRAVITY = 9.8;

/**
 * The spring that pops out of a pouf: its coil's radius, how many turns it has and how thick its
 * wire is, in metres; how long it wobbles once it has thrown them, and sinks back, in seconds.
 */
const COIL = { radius: 0.12, turns: 6, wire: 0.017, wobble: 0.75, sink: 0.25 } as const;

/**
 * The drips off one running back wet: how many fall at once, how often each falls again, in seconds,
 * and from how high, in metres. And the trail they leave: a spot every `step` metres along the way,
 * each `size` wide at first and gone in `fade` seconds.
 */
const DRIPS = { count: 3, every: 0.3, from: 0.45 } as const;
const TRAIL = { step: 0.45, size: 0.09, fade: 1.2 } as const;
/** How many spots of one's trail show at once at most, as fast as it runs. */
const TRAIL_SPOTS = 16;

/** Every table's seats, whose poufs a spring pops out of. */
const SEATS = TABLES.flatMap((table) => table.seats);

/** How high the ground or the pouf one sat on stands where a launch from `from` sets off. */
const springFoot = (from: Spot3): number =>
	SEATS.some((seat) => Math.hypot(seat.x - from.x, seat.z - from.z) < POUF.top) ? POUF.high : 0;

/** How long floating takes, which the balloon shrinks away at the end of. */
const FLOATING = stuntLength({ stunt: 'floated' });

/**
 * The spotlight on one alone with the crickets: its color, how bright it adds at its brightest, how
 * high over the ground it shines from and how wide it lands there, in metres; how high over the
 * ground it falls on whoever is in it, a seated head's top, and how bright it is there, as a share
 * of its brightest; how long it takes to drop on them, and to close on them as they come back up,
 * in seconds.
 */
const SPOTLIGHT = {
	color: '#FFE9A8',
	opacity: 0.95,
	high: 3.6,
	wide: 0.8,
	over: 1.15,
	dim: 0.35,
	drop: 0.15,
	close: 0.35,
} as const;

/**
 * How bright the spotlight's beam is `up` metres over its foot, as a share of its brightest: dim
 * where it falls on whoever is in it, so that their face shows through it, brightest just over
 * their head, and fading toward its tip, out of sight.
 */
function glowAt(up: number): number {
	const { over, dim, high } = SPOTLIGHT;
	const rise = 0.4;
	if (up <= over) return mix(dim, dim + 0.1, up / over);
	if (up <= over + rise) return mix(dim + 0.1, 1, (up - over) / rise);
	return mix(1, 0.1, (up - over - rise) / (high - over - rise));
}

/**
 * The tumbleweed that rolls past before them: how big it is round, how far either side of them it
 * rolls from and to, how far in from the outer edge of the table's top it rolls before one seated
 * there and how far before one standing elsewhere, in metres; how many hops it makes, how high, and
 * how quickly it grows in and shrinks away, as a share of its way.
 */
const WEED = {
	size: 0.5,
	across: 1.4,
	in: 0.24,
	ahead: 1,
	hops: 3,
	hop: 0.09,
	ends: 0.1,
} as const;

/** The table's half circle, in radians round its centre: its middle, and how far either side. */
const MIDDLE = (TABLE.middle * Math.PI) / 180;
const SWEEP = (TABLE.sweep * Math.PI) / 180;

export interface StuntEffects {
	/** Everything they draw, to put in the scene. */
	readonly object: THREE.Object3D;
	/**
	 * Draws what each of `playing` shows besides its character, its character's pose as `poseOf`
	 * gives it, the flash turned to the camera at `eye`.
	 */
	update(
		playing: readonly PlayingStunt[],
		poseOf: (avatar: number) => Readonly<Pose> | undefined,
		eye: { readonly x: number; readonly z: number },
	): void;
	/** Draws as `tier` says: its ink lines, its smoke and its water. */
	setTier(tier: Tier): void;
}

/** A geometry with every vertex in `color`, for the instanced toon. */
function painted(geometry: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
	geometry.deleteAttribute('uv');
	const n = geometry.getAttribute('position').count;
	const c = new THREE.Color(color);
	const colors = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
	geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
	geometry.setAttribute('aSlot', new THREE.BufferAttribute(new Float32Array(n).fill(-1), 1));
	return geometry;
}

/**
 * A star of `points` points, `r` metres to its tips and `inner` of that between them, `thick` of
 * that thick, facing +z.
 */
function star(points: number, r: number, inner: number, thick: number): THREE.BufferGeometry {
	const shape = new THREE.Shape();
	for (let i = 0; i < points * 2; i++) {
		const a = Math.PI / 2 + (i * Math.PI) / points;
		const k = i % 2 === 0 ? r : r * inner;
		if (i === 0) shape.moveTo(Math.cos(a) * k, Math.sin(a) * k);
		else shape.lineTo(Math.cos(a) * k, Math.sin(a) * k);
	}
	const g = new THREE.ExtrudeGeometry(shape, { depth: r * thick, bevelEnabled: false });
	g.translate(0, 0, (-r * thick) / 2);
	return g;
}

/** The balloon, its string's foot at the origin: the string, its knot and the balloon over it. */
function balloon(): {
	readonly whole: THREE.BufferGeometry;
	readonly rubber: THREE.BufferGeometry;
} {
	const rubber = painted(new THREE.SphereGeometry(1, 16, 12), P.red);
	rubber.scale(0.2, 0.25, 0.2);
	rubber.translate(0, STRING + 0.27, 0);
	const knot = painted(new THREE.ConeGeometry(0.035, 0.05, 8), P.red);
	knot.translate(0, STRING + 0.02, 0);
	const string = painted(new THREE.CylinderGeometry(0.005, 0.005, STRING, 4), INK);
	string.translate(0, STRING / 2, 0);
	const parts = [rubber.toNonIndexed(), knot.toNonIndexed(), string.toNonIndexed()];
	const whole = mergeGeometries(parts);
	if (!whole) throw new Error('The plaza could not merge the balloon');
	for (const part of [knot, string, ...parts]) part.dispose();
	return { whole, rubber };
}

/** A coil spring a metre tall, its foot at the origin, standing along +y. */
function coil(): THREE.BufferGeometry {
	const points: THREE.Vector3[] = [];
	const steps = COIL.turns * 12;
	for (let i = 0; i <= steps; i++) {
		const a = (TAU * COIL.turns * i) / steps;
		points.push(new THREE.Vector3(Math.cos(a) * COIL.radius, i / steps, Math.sin(a) * COIL.radius));
	}
	const curve = new THREE.CatmullRomCurve3(points);
	return painted(new THREE.TubeGeometry(curve, steps, COIL.wire, 5, false), '#B9BFCB');
}

/**
 * The spotlight's beam, its tip at the origin: an open cone a metre tall to its foot at -y and a
 * metre round there, inside and out, so that a one-sided material draws both, as bright up its
 * height as `glowAt` says, drawn `SPOTLIGHT.high` tall; and the pool of light at its foot. Its
 * brightness is the fade's, by its height on it.
 */
function beam(): THREE.BufferGeometry {
	const cone = new THREE.ConeGeometry(1, 1, 24, 12, true);
	cone.translate(0, -0.5, 0);
	// Each ring's height on it, from its foot up, as the cone's own texture height has it.
	const uv = cone.getAttribute('uv');
	for (let i = 0; i < uv.count; i++) uv.setY(i, glowAt(uv.getY(i) * SPOTLIGHT.high));
	const pool = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
	pool.translate(0, -1, 0);
	const spread = pool.getAttribute('uv');
	const at = pool.getAttribute('position');
	for (let i = 0; i < spread.count; i++) {
		const out = Math.hypot(at.getX(i), at.getZ(i));
		spread.setXY(i, 0.5, 0.9 - 0.55 * out);
	}
	const whole = mergeGeometries([cone, backFaces(cone), pool]);
	if (!whole) throw new Error('The plaza could not merge the spotlight');
	cone.dispose();
	pool.dispose();
	return whole;
}

/** A tumbleweed a metre round about its middle: a tangle of dry loops, each turned its own way. */
function tumbleweed(): THREE.BufferGeometry {
	const turns: readonly (readonly [number, number, number, number])[] = [
		[0, 0, 0, 0.46],
		[Math.PI / 2, 0, 0, 0.44],
		[0, Math.PI / 2, 0, 0.45],
		[0.8, 0.8, 0, 0.4],
		[-0.8, 0.3, 1.05, 0.43],
		[1.05, -0.6, 0.8, 0.38],
	];
	const loops = turns.map(([x, y, z, r], i) =>
		painted(new THREE.TorusGeometry(r, 0.045, 5, 20), i % 2 ? '#C89A5A' : '#E2C07E')
			.rotateX(x)
			.rotateY(y)
			.rotateZ(z),
	);
	const whole = mergeGeometries(loops);
	if (!whole) throw new Error('The plaza could not merge the tumbleweed');
	for (const loop of loops) loop.dispose();
	return whole;
}

/** `angle` turned whole turns to within half a turn of `near`, in radians. */
const wrapNear = (angle: number, near: number): number =>
	near + ((((angle - near + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

/** One kind of effect: its instanced mesh, maybe its ink line, and how many it draws this frame. */
interface Pool {
	readonly mesh: THREE.InstancedMesh;
	readonly hull: THREE.InstancedMesh | null;
	count: number;
}

/** Builds the effects into `parent`, drawn at `tier`. They're freed with the plaza's scene. */
export function buildStuntEffects(
	{
		materials,
		outline,
		reducedMotion,
		textures,
	}: Pick<SceneKit, 'materials' | 'outline' | 'reducedMotion' | 'textures'>,
	tier: Tier,
): StuntEffects {
	const material = instancedToon(materials.gradientMap);
	// As the avatars' eyes and mouths are drawn, so that the same program draws it, bright in any
	// light, as a flash is.
	const unlit = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
	const object = dynamic(new THREE.Group());
	// For whoever looks into the scene, as a check counting what the plaza holds: what the stunts
	// draw, each piece hidden until one plays.
	object.name = 'stunts';
	const white = (n: number): THREE.InstancedBufferAttribute =>
		new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
	/**
	 * A pool of `count` of `geometry`, with its ink line around `inked` where given, lit as the plaza's
	 * balloons, or `bright`, unlit.
	 */
	const pool = (
		geometry: THREE.BufferGeometry,
		count: number,
		inked?: THREE.BufferGeometry,
		bright = false,
	): Pool => {
		// The instanced toon's three colors per instance, white: each vertex keeps its own.
		for (const name of ['iCol0', 'iCol1', 'iCol2']) geometry.setAttribute(name, white(count));
		const mesh = new THREE.InstancedMesh(geometry, bright ? unlit : material, count);
		mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
		if (bright) mesh.instanceColor = white(count);
		// As the plaza's balloons, so that the same program draws them, but casting no shadow: too
		// small and too quick for one.
		mesh.receiveShadow = !bright;
		mesh.castShadow = false;
		mesh.frustumCulled = false;
		mesh.count = 0;
		mesh.visible = false;
		object.add(mesh);
		let hull: THREE.InstancedMesh | null = null;
		if (inked) {
			const shape = new THREE.InstancedMesh(inked, material, count);
			shape.instanceMatrix = mesh.instanceMatrix;
			hull = outline.hullForInstanced(shape);
			hull.count = 0;
			hull.visible = false;
			object.add(hull);
		}
		return { mesh, hull, count: 0 };
	};

	const starShape = painted(star(5, STARS.size, 0.45, 0.35), P.yellow);
	const stars = pool(starShape, MOST * STARS.count, starShape);
	const puff = painted(new THREE.IcosahedronGeometry(1, 1), '#9A93A6');
	const smoke = pool(puff, MOST * PUFFS.high, puff);
	const flash = pool(painted(star(8, 1, 0.5, 0.06), '#FFF6C2'), MOST, undefined, true);
	const { whole, rubber } = balloon();
	const balloons = pool(whole, MOST, rubber);
	const drops = pool(
		painted(new THREE.IcosahedronGeometry(0.045, 0), '#8FE3FF'),
		SPLASHES * (SPLASH.drops + SPRAY.drops + DRIPS.count),
	);
	const spring = coil();
	const springs = pool(spring, MOST, spring);
	const spot = painted(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), '#7CCBE8');
	const trail = pool(spot, SPLASHES * TRAIL_SPOTS);
	const weed = tumbleweed();
	const weeds = pool(weed, MOST, weed);
	const pools = [stars, smoke, flash, balloons, drops, springs, trail, weeds];

	// As the street lamps' glows are drawn, a map's light added to what's behind it, so that the
	// same program draws it: as an instanced mesh, it would need one of its own.
	const light = new THREE.MeshBasicMaterial({
		color: SPOTLIGHT.color,
		map: textures.fade,
		transparent: true,
		opacity: SPOTLIGHT.opacity,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
	});
	const shape = beam();
	const spotlights = Array.from({ length: MOST }, () => {
		const mesh = new THREE.Mesh(shape, light);
		mesh.castShadow = mesh.receiveShadow = false;
		mesh.visible = false;
		object.add(mesh);
		return mesh;
	});
	let lit = 0;

	let puffs = PUFFS[tier];
	let water = tier !== 'low';
	let inked = TIERS[tier].outlines;

	// Made once, as everything here, rather than on every frame.
	const onWay = { x: 0, z: 0 };
	const axis = new THREE.Vector3();
	const matrix = new THREE.Matrix4();
	const at = new THREE.Vector3();
	const turn = new THREE.Quaternion();
	const tilt = new THREE.Euler();
	const size = new THREE.Vector3();

	/** Draws the next of `p` at `spot`, turned by `x`, `y` and `z` radians, `s` times its size. */
	const put = (p: Pool, spot: Spot3, s: number, x = 0, y = 0, z = 0): void =>
		putSized(p, spot, s, s, x, y, z);
	/** Draws the next of `p` at `spot`, turned as `put` does, `across` its size wide, `tall` tall. */
	const putSized = (
		p: Pool,
		spot: Spot3,
		across: number,
		tall: number,
		x = 0,
		y = 0,
		z = 0,
	): void => {
		if (across <= 0 || tall <= 0 || p.count >= p.mesh.instanceMatrix.count) return;
		tilt.set(x, y, z);
		size.set(across, tall, across);
		matrix.compose(at.set(spot.x, spot.y, spot.z), turn.setFromEuler(tilt), size);
		p.mesh.setMatrixAt(p.count++, matrix);
	};

	/** A drop thrown from `from` at (`out` across, `up`) metres a second along `angle`, `s` seconds on. */
	const thrown = (from: Spot3, angle: number, out: number, up: number, s: number): Spot3 => ({
		x: from.x + Math.cos(angle) * out * s,
		y: from.y + up * s - (GRAVITY / 2) * s * s,
		z: from.z + Math.sin(angle) * out * s,
	});

	const dizzy = (t: number, pose: Readonly<Pose>, weight: number): void => {
		const top = onBody(pose, HEAD_TOP + STARS.over);
		const round = reducedMotion ? 0 : TAU * STARS.turns * t;
		const s = (reducedMotion ? 1 : dizziness(t)) * weight;
		for (let i = 0; i < STARS.count; i++) {
			const a = round + (TAU * i) / STARS.count;
			const spot = {
				x: top.x + Math.cos(a) * STARS.out,
				y: top.y + 0.04 * Math.sin(2 * a),
				z: top.z + Math.sin(a) * STARS.out,
			};
			put(stars, spot, s, 0, reducedMotion ? 0.4 * i : 2 * a, 0);
		}
	};

	const scorched = (t: number, pose: Readonly<Pose>, weight: number, eye: Spot3): void => {
		if (reducedMotion) return;
		if (t < FLASH.length) {
			// Before their face on the camera's side, whichever screen's, so that their body never
			// hides it, and turned to the camera.
			const middle = onBody(pose, FLASH.up);
			const face = Math.atan2(eye.x - middle.x, eye.z - middle.z);
			const burst = {
				x: middle.x + Math.sin(face) * FLASH.out,
				y: middle.y,
				z: middle.z + Math.cos(face) * FLASH.out,
			};
			const s = FLASH.size * Math.sin((Math.PI * t) / FLASH.length) * weight;
			put(flash, burst, s, 0, face, t * 4);
		}
		const head = onBody(pose, HEAD_TOP - 0.05);
		for (let i = 0; i < puffs; i++) {
			const a = (t - SMOKE.first - SMOKE.apart * i) / SMOKE.life;
			if (a < 0 || a >= 1) continue;
			const way = i * 2.4 + 0.6;
			const spot = {
				x: head.x + Math.cos(way) * 0.14 * a,
				y: head.y + SMOKE.rise * a,
				z: head.z + Math.sin(way) * 0.14 * a,
			};
			put(smoke, spot, (0.1 + 0.11 * a) * Math.sin(Math.PI * a) ** 0.6 * weight, a, way, 0);
		}
	};

	const floated = (t: number, pose: Readonly<Pose>, weight: number): void => {
		const s = reducedMotion
			? 1
			: Math.min(t / FLOATED.grow, (FLOATING - t) / FLOATED.land, 1) * weight;
		const hand = onBody(pose, HAND.up, HAND.ahead, HAND.side);
		put(balloons, hand, Math.max(0, s), 0, pose.facing, -0.6 * pose.sway);
	};

	/**
	 * The spring that pops out of the pouf, or the ground, launch `r` sets off from: winding unseen,
	 * popping out under them as they're thrown, then wobbling, and sinking back.
	 */
	const springOf = (r: PlayingStunt, from: Spot3): void => {
		const times = launchTimes(r.move.stunt === 'launched' ? r.move.to : 'rim');
		const foot = springFoot(from);
		const full = from.y + SPRING.reach - foot;
		let tall = 0;
		let sway = 0;
		if (r.t >= times.pop && r.t < times.off) {
			// Under them as it throws them.
			const u = (r.t - times.pop) / LAUNCH.pop;
			tall = from.y + mix(-SPRING.press, SPRING.reach, 1 - (1 - u) ** 2) - foot;
		} else if (r.t >= times.off) {
			const s = r.t - times.off;
			const dying = Math.exp(-4 * s);
			tall = full * (1 + 0.22 * dying * Math.sin(TAU * 5 * s));
			sway = 0.3 * dying * Math.sin(TAU * 3 * s);
			const sinking = s - COIL.wobble;
			if (sinking >= COIL.sink) return;
			if (sinking > 0) tall *= 1 - sinking / COIL.sink;
		}
		if (tall < 0.01) return;
		putSized(
			springs,
			{ x: from.x, y: foot, z: from.z },
			r.weight,
			tall * r.weight,
			sway,
			0,
			sway * 0.6,
		);
	};

	/**
	 * What one running back wet off launch `r` drips: a few drops falling off them as they run, and a
	 * short trail of drips on the ground behind them, each fading, all gone once they're back.
	 */
	const drippingOf = (r: PlayingStunt, ground: number): void => {
		const back = r.back;
		if (!back || r.move.stunt !== 'launched') return;
		const s = r.t - launchTimes(r.move.to).back;
		const settled = s - back.time;
		if (s < 0 || settled >= LAUNCH.settle) return;
		const length = routeLength(back.route);
		const speed = length / back.time;
		const first = back.route[0];
		const second = back.route[1];
		// Off the rim, onto the paving, before the drips begin.
		const off = first && second ? Math.hypot(second.x - first.x, second.z - first.z) : 0;
		const going = settled > 0 ? 1 - settled / LAUNCH.settle : 1;
		// The drops, each falling from where they were as it left them.
		if (settled < 0) {
			for (let i = 0; i < DRIPS.count; i++) {
				const q = (s + (i * DRIPS.every) / DRIPS.count) % DRIPS.every;
				const d = speed * (s - q);
				if (d < off) continue;
				alongRoute(back.route, d, onWay);
				const y = ground + DRIPS.from - (GRAVITY / 2) * q * q;
				if (y <= ground) continue;
				const side = (i - 1) * 0.12;
				put(drops, { x: onWay.x + side, y, z: onWay.z - side }, 0.6);
			}
		}
		// The trail, a spot every step along the way since a while ago, the oldest fading first.
		const reached = Math.min(length, speed * s);
		const since = Math.max(off, speed * (s - TRAIL.fade));
		for (let k = Math.ceil((since - off) / TRAIL.step); ; k++) {
			const d = off + k * TRAIL.step;
			if (d > reached || k < 0) break;
			const age = s - d / speed;
			const left = (1 - age / TRAIL.fade) * going;
			if (left <= 0) continue;
			alongRoute(back.route, d, onWay);
			const side = k % 2 === 0 ? 0.07 : -0.07;
			const size = TRAIL.size * (0.75 + 0.5 * (((k * 7) % 5) / 5)) * left;
			put(trail, { x: onWay.x + side, y: ground + 0.004, z: onWay.z - side }, size);
		}
	};

	const launched = (r: PlayingStunt, pose: Readonly<Pose>): void => {
		if (reducedMotion || r.from === null || r.move.stunt !== 'launched') return;
		springOf(r, r.from);
		if (!water || r.move.to !== 'fountain') return;
		const times = launchTimes(r.move.to);
		const s = r.t - times.land;
		if (s >= 0 && s < SPLASH.life) {
			const spot = landing('fountain', r.from, r.shownTo);
			const from = { x: spot.x, y: BASIN.water, z: spot.z };
			for (let i = 0; i < SPLASH.drops; i++) {
				const k = ((i * 7) % SPLASH.drops) / SPLASH.drops;
				const drop = thrown(
					from,
					(TAU * i) / SPLASH.drops,
					SPLASH.out * (0.6 + 0.8 * k),
					SPLASH.up * (0.8 + 0.5 * k),
					s,
				);
				if (drop.y >= BASIN.water) put(drops, drop, 1);
			}
		}
		const shakeFrom = times.land + LAUNCH.bob + LAUNCH.climb;
		for (let i = 0; i < SPRAY.drops; i++) {
			const q = r.t - shakeFrom - (i * LAUNCH.shake) / SPRAY.drops;
			if (q < 0 || q >= SPRAY.life) continue;
			const body = onBody(pose, 0.5);
			put(drops, thrown(body, pose.facing + i * 2.4, SPRAY.out, SPRAY.up, q), 0.8);
		}
		drippingOf(r, 0);
	};

	/**
	 * The spotlight on one alone with the crickets, `t` seconds in, where they were as it started:
	 * dropping on them from over their head, and closing on them as they come back up.
	 */
	const spotlight = (t: number, from: Place, weight: number): void => {
		const mesh = spotlights[lit];
		if (!mesh) return;
		lit++;
		const drop = reducedMotion ? 1 : easeOut(t / SPOTLIGHT.drop);
		const open = reducedMotion ? 1 : 1 - smooth((t - CRICKETS.rise) / SPOTLIGHT.close);
		const wide = SPOTLIGHT.wide * drop * open * weight;
		mesh.visible = wide > 1e-3;
		mesh.position.set(from.x, SPOTLIGHT.high, from.z);
		mesh.scale.set(Math.max(wide, 1e-3), SPOTLIGHT.high * drop, Math.max(wide, 1e-3));
	};

	/**
	 * The tumbleweed rolling past before one alone with the crickets, `t` seconds in, where they
	 * were as it started: round the table's top before one seated at it, or across the ground
	 * before one standing, hopping, from one side of them to the other.
	 */
	const tumbling = (t: number, from: Place, weight: number): void => {
		const u = (t - CRICKETS.roll) / CRICKETS.rolling;
		if (reducedMotion || u < 0 || u >= 1) return;
		const s = WEED.size * Math.min(1, u / WEED.ends, (1 - u) / WEED.ends) * weight;
		if (s <= 0 || weeds.count >= weeds.mesh.instanceMatrix.count) return;
		let floor = 0;
		let length = 2 * WEED.across;
		if (SEATS.some((seat) => Math.hypot(seat.x - from.x, seat.z - from.z) < POUF.top)) {
			// Round the table's curve before them, kept on its top.
			const round = TABLE.radius + TABLE.half - WEED.in;
			const middle = wrapNear(Math.atan2(from.z - TABLE.centre.z, from.x - TABLE.centre.x), MIDDLE);
			const start = Math.max(MIDDLE - SWEEP, middle - WEED.across / round);
			const end = Math.min(MIDDLE + SWEEP, middle + WEED.across / round);
			const a = mix(start, end, u);
			at.set(TABLE.centre.x + Math.cos(a) * round, 0, TABLE.centre.z + Math.sin(a) * round);
			onWay.x = -Math.sin(a);
			onWay.z = Math.cos(a);
			floor = TABLE.top;
			length = (end - start) * round;
		} else {
			// Across before them, from their right to their left.
			onWay.x = Math.cos(from.facing);
			onWay.z = -Math.sin(from.facing);
			const along = mix(-WEED.across, WEED.across, u);
			at.set(
				from.x + Math.sin(from.facing) * WEED.ahead + onWay.x * along,
				0,
				from.z + Math.cos(from.facing) * WEED.ahead + onWay.z * along,
			);
		}
		const r = WEED.size / 2;
		at.y = floor + r + WEED.hop * Math.abs(Math.sin(Math.PI * WEED.hops * u));
		// Rolled as far round as it has come, about the level line across its way.
		axis.set(onWay.z, 0, -onWay.x);
		turn.setFromAxisAngle(axis, (u * length) / r);
		matrix.compose(at, turn, size.set(s, s, s));
		weeds.mesh.setMatrixAt(weeds.count++, matrix);
	};

	const eyeAt = { x: 0, y: 0, z: 0 };

	return {
		object,
		update(playing, poseOf, eye) {
			for (const p of pools) p.count = 0;
			lit = 0;
			eyeAt.x = eye.x;
			eyeAt.z = eye.z;
			for (const r of playing) {
				const pose = poseOf(r.avatar);
				// One looking on at another's stunt draws nothing of it.
				if (!pose || r.weight <= 0 || r.watching !== null) continue;
				switch (r.move.stunt) {
					case 'dizzy':
						dizzy(r.t, pose, r.weight);
						break;
					case 'scorched':
						if (r.t < SCORCHED.length) scorched(r.t, pose, r.weight, eyeAt);
						break;
					case 'floated':
						floated(r.t, pose, r.weight);
						break;
					case 'launched':
						launched(r, pose);
						break;
					case 'crickets':
						if (r.from === null) break;
						spotlight(r.t, r.from, r.weight);
						tumbling(r.t, r.from, r.weight);
						break;
					case 'blownBack':
						break;
				}
			}
			for (let i = lit; i < spotlights.length; i++) {
				const mesh = spotlights[i];
				if (mesh) mesh.visible = false;
			}
			for (const p of pools) {
				const shows = p.count > 0;
				p.mesh.count = p.count;
				p.mesh.visible = shows;
				if (shows) p.mesh.instanceMatrix.needsUpdate = true;
				if (p.hull) {
					p.hull.count = p.count;
					p.hull.visible = shows && inked;
				}
			}
		},
		setTier(next) {
			puffs = PUFFS[next];
			water = next !== 'low';
			inked = TIERS[next].outlines;
			for (const p of pools) if (p.hull) p.hull.visible = inked && p.count > 0;
		},
	};
}
