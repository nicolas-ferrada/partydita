// What the stunts draw besides their characters: the stars round a dizzy one's head, the flash and
// the puffs of smoke of one scorched, the balloon one floats by, the spring that pops out of a pouf
// and launches one, and the water it splashes up out of the fountain, shakes off, and drips running
// back, with a short trail of drips on the ground; the pie thrown in one's face, the cream it
// leaves there, and the cream that splatters off; the spotlight on one alone with the crickets,
// and the tumbleweed that rolls past before them; and the tomatoes thrown at one, the red splats
// they leave on them, and the juice they splash. Each is one instanced mesh, drawn with the
// programs the plaza has compiled already, the instanced toon and the ink line, or for the flash,
// the avatars' own unlit one, made once with room for a whole table's, and hidden while it has
// nothing to draw; but the spotlights, each a mesh of its own, since no instanced program draws
// light added to what's behind it, drawn with the one the street lamps' glows are. The lowest tier
// draws no water and less smoke. With less motion, nothing flies, flashes, springs, rolls or
// circles: the stars, the balloon and the spotlight hold still, and the cream and the splats stay
// on the body. And the watermelon dropped on one's head, half of it worn as a helmet and half
// rolling off; with less motion, the helmet alone, still.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BODY_PROFILE, SCALE, TIP_PIVOT } from '../avatars/body';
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
	arcAt,
	CRICKETS,
	dizziness,
	easeOut,
	FLOATED,
	LAUNCH,
	launchTimes,
	landing,
	onBody,
	PIE,
	PIE_AT,
	TOMATO_HITS,
	TOMATOES,
	TOMATOES_AT,
	SCORCHED,
	smooth,
	SPRING,
	stuntLength,
	WATERMELON,
	WATERMELON_AT,
	type Place,
	type Spot3,
} from './motion';
import type { PlayingStunt } from './play';
import { alongRoute, routeLength } from './route';

const TAU = Math.PI * 2;
const mix = (a: number, b: number, w: number): number => a + (b - a) * w;
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
/** Eases 0 to 1 in and out, as smoothstep does. */
const smooth01 = (x: number): number => {
	const u = clamp01(x);
	return u * u * (3 - 2 * u);
};
const UP = new THREE.Vector3(0, 1, 0);
/** How high a body's middle is in its own units, which it tips over about (`TIP_PIVOT`). */
const PIVOT = TIP_PIVOT / SCALE;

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

/**
 * The pie, in the body's own units, as everything on a face is (`avatars/parts.ts`): its tin's
 * radius at its rim and at its bottom, how deep the tin is, and how high its cream is piled. Big
 * enough to cover a face and the cheeks round it, so that it reads at a distance.
 */
const PIE_TIN = { rim: 0.23, bottom: 0.2, deep: 0.06, cream: 0.13 } as const;
/** The tin's color: a light aluminium, which shows on any face. */
const TIN = '#D3D8E2';
/**
 * Where the pie sticks on a face, in the body's own units: its middle's height, between the eyes
 * and the mouth, and how far before the body's middle its tin stands, the cream squashed between.
 */
const ON_FACE = { up: 0.42, out: 0.4 } as const;
/** How far before the body's middle the cream on a face shrinks away to, in its own units. */
const FACE_INSIDE = 0.25;
/**
 * The pie's throw, in metres: how far before the face it's thrown from, how far round to their
 * side, in radians, so that it crosses the camera's view rather than coming straight down it, and
 * how much higher; and how much higher than that its arc rises.
 */
const THROW = { out: 2.3, round: 0.9, up: 0.6, peak: 0.15 } as const;
/**
 * How the pie's plate goes, in the body's own units and radians: as it hits, squashed to how deep
 * and grown how much wider; how far down the face it slides and how far its top peels off as it
 * does. Then it drops off, tumbling forward, falling for how long, in seconds.
 */
const PLATE = { squashed: 0.45, wider: 0.15, slide: 0.2, peel: 0.55, fall: 0.4 } as const;
/** The cream's color: off-white, so that it reads as cream beside the eyes' white. */
const CREAM = '#FFF4E2';
/**
 * The cream that splatters off as the pie hits, and off the face as they shake it: how many dollops,
 * how long each flies, in seconds, and how fast, in metres a second.
 */
const SPLATTER = { dollops: 10, life: 0.45, out: 2.2 } as const;
const SHAKEN = { dollops: 8, life: 0.4, out: 2, up: 1.1 } as const;

/** A tomato's red, deeper than the balloons', and its green top. */
const TOMATO = '#E5392B';
const TOMATO_TOP = '#3E9B4F';
/** How big a tomato is round, in metres: a big one, so that it reads in flight from afar. */
const TOMATO_SIZE = 0.11;
/**
 * The volley's throws, in metres: how far from where each hits it's thrown from, on the camera's
 * side, as from an audience before them; how far to either side each is thrown from; how much lower
 * than where it hits; and how much higher than the higher end each arc rises.
 */
const VOLLEY = { out: 2.6, sides: [-0.7, 0.5, -0.3, 0.8, 0.1], low: 0.35, peak: 0.45 } as const;
/**
 * Where each tomato hits, as (across, up) on the body's front, in its own units, in the order they
 * hit: the brow, the chest, a cheek, the chest again, the top of the head, all over a table's top. Those on the face are
 * wiped off as it wipes it.
 */
const SPLATS: readonly (readonly [number, number])[] = [
	[0.08, 0.53],
	[-0.17, 0.3],
	[-0.2, 0.43],
	[0.2, 0.27],
	[0.03, 0.62],
];
/** How high up the body a splat is on the face, in its own units, and wiped off with it. */
const FACE_FROM = 0.35;
/** How big a splat is across, in the body's own units. */
const SPLAT_SIZE = 0.14;
/** The juice each hit splashes: how many drops, how long each flies, and how fast. */
const JUICE = { drops: 6, life: 0.3, out: 1.4 } as const;

/**
 * The watermelon: its halves, falling and thrown off, how big round and how tall to a dome's top,
 * in metres, and how far over their head it falls from; worn as a helmet, in the body's own units,
 * how big round and tall, how high its cut face sits on the body, round the head over its eyes, and
 * how far it's cocked, in radians, and how far it lifts as it goes; and the half that rolls off:
 * where it lands, ahead of them and to their right, in metres: on the middle of the table's top
 * before one seated, nearer the camera than the faces, so that it covers none from the column's
 * camera or the band's; how high it arcs, how long it flies, in seconds, and how far it rocks once
 * there, in radians; and how small a share of their size they're gone at, as they go.
 */
const MELON = {
	round: 0.36,
	tall: 0.4,
	from: 2.4,
	helmet: { round: 0.31, tall: 0.3, at: 0.5, cocked: 0.18, lift: 0.5 },
	rolls: { ahead: 1, side: 0.4, peak: 0.45, flight: 0.4, rock: 0.3 },
	gone: 0.08,
} as const;
/** The watermelon's colors: its rind's dark and light stripes, its edge, its pale ring, its flesh. */
const RIND = { dark: '#2E7A38', light: '#86C96B', edge: '#4F9A40' } as const;
const FLESH = { pale: '#F4EFC9', red: '#EE4458', seed: '#2A1A14' } as const;
/** How many stripes its rind has round it, and how many seeds show on its cut face. */
const STRIPES = 10;
const SEEDS = 7;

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

/** `geometry` without its index, each triangle painted the color `colorOf` gives its middle. */
function paintedBy(
	geometry: THREE.BufferGeometry,
	colorOf: (x: number, y: number, z: number) => string,
): THREE.BufferGeometry {
	const flat = painted(geometry.toNonIndexed(), '#FFFFFF');
	geometry.dispose();
	const at = flat.getAttribute('position');
	const colors = flat.getAttribute('color');
	const c = new THREE.Color();
	for (let i = 0; i + 2 < at.count; i += 3) {
		const x = (at.getX(i) + at.getX(i + 1) + at.getX(i + 2)) / 3;
		const y = (at.getY(i) + at.getY(i + 1) + at.getY(i + 2)) / 3;
		const z = (at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2)) / 3;
		c.set(colorOf(x, y, z));
		for (let k = 0; k < 3; k++) colors.setXYZ(i + k, c.r, c.g, c.b);
	}
	return flat;
}

/**
 * Half a watermelon, its dome up: a metre round and a metre tall to its dome's top, its cut face at
 * the origin facing down. Its rind striped dark and light over its dome; on its face, its red flesh,
 * a pale ring and the rind's edge round it, and its black seeds, just out of it.
 */
function melonHalf(): THREE.BufferGeometry {
	const dome = paintedBy(new THREE.SphereGeometry(1, 30, 8, 0, TAU, 0, Math.PI / 2), (x, _y, z) => {
		const stripe = Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * STRIPES * 2);
		return stripe % 2 === 0 ? RIND.dark : RIND.light;
	});
	// Facing down, as the dome's open side.
	const flesh = painted(
		new THREE.CircleGeometry(0.82, 30).rotateX(Math.PI / 2).toNonIndexed(),
		FLESH.red,
	);
	const pale = painted(
		new THREE.RingGeometry(0.82, 0.92, 30).rotateX(Math.PI / 2).toNonIndexed(),
		FLESH.pale,
	);
	const edge = painted(
		new THREE.RingGeometry(0.92, 1, 30).rotateX(Math.PI / 2).toNonIndexed(),
		RIND.edge,
	);
	const seeds = Array.from({ length: SEEDS }, (_, i) => {
		const a = (TAU * i) / SEEDS + 0.3;
		const out = i % 2 === 0 ? 0.52 : 0.38;
		const seed = new THREE.SphereGeometry(1, 6, 4).scale(0.05, 0.03, 0.09).rotateY(-a);
		seed.translate(Math.cos(a) * out, -0.02, Math.sin(a) * out);
		return painted(seed.toNonIndexed(), FLESH.seed);
	});
	const parts = [dome, flesh, pale, edge, ...seeds];
	const whole = mergeGeometries(parts);
	if (!whole) throw new Error('The plaza could not merge the watermelon');
	for (const part of parts) part.dispose();
	return whole;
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
 * A cream pie in its tin, in the body's own units, its tin's bottom at the origin facing +z and its
 * cream toward -z, toward the face it's thrown at: the tin, the cream piled in it, a whipped ring
 * round its rim, and a cherry on top.
 */
function creamPie(): THREE.BufferGeometry {
	const { rim, bottom, deep, cream } = PIE_TIN;
	const tin = new THREE.CylinderGeometry(bottom, rim, deep, 18).rotateX(Math.PI / 2);
	tin.translate(0, 0, -deep / 2);
	const dome = new THREE.SphereGeometry(1, 16, 6, 0, TAU, 0, Math.PI / 2);
	dome.scale(rim * 0.92, cream, rim * 0.92).rotateX(-Math.PI / 2);
	dome.translate(0, 0, -deep);
	// Over the tin's rim, so that it rings the tin's bottom with cream seen from behind too.
	const ring = new THREE.TorusGeometry(rim, 0.05, 6, 20);
	ring.translate(0, 0, -deep);
	const cherry = new THREE.SphereGeometry(0.04, 8, 6);
	cherry.translate(0, 0, -deep - cream - 0.025);
	// Indexed, as each part is, so that each corner is worked out once however many faces share it.
	const parts = [
		painted(tin, TIN),
		painted(dome, CREAM),
		painted(ring, CREAM),
		painted(cherry, P.red),
	];
	const whole = mergeGeometries(parts);
	if (!whole) throw new Error('The plaza could not merge the pie');
	for (const part of parts) part.dispose();
	return whole;
}

/**
 * Where a point `across` the body's front and `up` it lies on the body's surface, in its own units:
 * how far before its middle, and the way it faces there, round from straight ahead.
 */
function onSurface(across: number, up: number): { readonly ahead: number; readonly way: number } {
	const r = bodyRadiusAt(up);
	const ahead = Math.sqrt(Math.max(0, r * r - across * across));
	return { ahead, way: Math.atan2(across, ahead) };
}

/** The body's radius `y` up its outline, in its own units. */
function bodyRadiusAt(y: number): number {
	let below = BODY_PROFILE[0] ?? [0, 0];
	for (const point of BODY_PROFILE) {
		if (point[1] >= y) {
			const span = point[1] - below[1];
			return span > 0 ? mix(below[0], point[0], (y - below[1]) / span) : point[0];
		}
		below = point;
	}
	return below[0];
}

/**
 * The dollops of cream a pie leaves on a face, as (across, up, size, how much longer than wide), in
 * the body's own units: over the whole face, the brow, the cheeks, the mouth and the chin, but for
 * the eyes, which look out of it, a few dripping down.
 */
const FACE_CREAM: readonly (readonly [number, number, number, number])[] = [
	// The brow.
	[0, 0.59, 0.1, 1],
	[-0.13, 0.575, 0.09, 1],
	[0.13, 0.58, 0.09, 1],
	[-0.05, 0.645, 0.075, 1],
	[0.07, 0.645, 0.07, 1],
	[-0.23, 0.55, 0.07, 1],
	[0.23, 0.545, 0.07, 1],
	// Between and beside the eyes.
	[0, 0.5, 0.05, 1],
	[-0.265, 0.45, 0.08, 1],
	[0.265, 0.44, 0.08, 1],
	// The mouth and the cheeks.
	[0, 0.33, 0.085, 1],
	[-0.1, 0.3, 0.08, 1],
	[0.1, 0.305, 0.08, 1],
	[-0.2, 0.33, 0.08, 1],
	[0.2, 0.32, 0.08, 1],
	[-0.275, 0.34, 0.075, 1],
	[0.27, 0.33, 0.075, 1],
	// The chin.
	[-0.12, 0.22, 0.08, 1],
	[0.11, 0.225, 0.08, 1],
	[0, 0.21, 0.085, 1],
	[-0.22, 0.24, 0.06, 1],
	[0.22, 0.235, 0.06, 1],
	// Dripping off it.
	[-0.17, 0.15, 0.04, 2],
	[0.08, 0.12, 0.035, 2.2],
	[0.25, 0.17, 0.04, 1.8],
];

/**
 * The cream a pie leaves on a face, in the body's own units, on the face of a body at the origin:
 * each dollop a coarse sphere, 1,400 triangles in all, as a whole table may wear it at once.
 */
function faceCream(): THREE.BufferGeometry {
	const parts = FACE_CREAM.map(([x, y, size, long]) => {
		const { ahead: z, way } = onSurface(x, y);
		const blob = new THREE.SphereGeometry(1, 7, 5);
		blob.scale(size, size * long, size * 0.5).rotateY(way);
		// Out of the body a little along the way it faces there, and dripping down where it's long.
		blob.translate(
			x + Math.sin(way) * size * 0.15,
			y - (long - 1) * size * 0.5,
			z + Math.cos(way) * size * 0.15,
		);
		return painted(blob, CREAM);
	});
	const whole = mergeGeometries(parts);
	if (!whole) throw new Error('The plaza could not merge the cream');
	for (const part of parts) part.dispose();
	return whole;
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

/** A tomato a metre round, its green top up: the fruit, and a flat star of leaves over it. */
function tomato(): THREE.BufferGeometry {
	const fruit = new THREE.SphereGeometry(1, 10, 7);
	fruit.scale(1, 0.85, 1);
	const top = new THREE.ConeGeometry(0.45, 0.25, 5);
	top.translate(0, 0.9, 0);
	const parts = [painted(fruit, TOMATO), painted(top, TOMATO_TOP)];
	const whole = mergeGeometries(parts);
	if (!whole) throw new Error('The plaza could not merge the tomato');
	for (const part of parts) part.dispose();
	return whole;
}

/**
 * A splat of tomato, a unit across, flat and facing +z: a squashed middle, lobes round it, and a
 * drip running down.
 */
function splat(): THREE.BufferGeometry {
	const lobes: [number, number, number][] = [
		[0, 0, 0.5],
		[0.5, 0.15, 0.22],
		[-0.42, 0.3, 0.2],
		[-0.35, -0.38, 0.24],
		[0.38, -0.36, 0.18],
		[0.05, 0.52, 0.17],
	];
	const parts = lobes.map(([x, y, r]) => {
		const lobe = new THREE.SphereGeometry(1, 7, 5);
		lobe.scale(r, r, r * 0.3).translate(x, y, 0);
		return painted(lobe, TOMATO);
	});
	const drip = new THREE.SphereGeometry(1, 7, 5);
	drip.scale(0.12, 0.38, 0.06).translate(-0.12, -0.62, 0);
	parts.push(painted(drip, TOMATO));
	const whole = mergeGeometries(parts);
	if (!whole) throw new Error('The plaza could not merge the splat');
	for (const part of parts) part.dispose();
	return whole;
}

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
	const pieShape = creamPie();
	const pies = pool(pieShape, MOST, pieShape);
	const creamShape = faceCream();
	const creams = pool(creamShape, MOST, creamShape);
	const dollops = pool(
		painted(new THREE.IcosahedronGeometry(0.065, 0), CREAM),
		MOST * (SPLATTER.dollops + SHAKEN.dollops),
	);
	const weed = tumbleweed();
	const weeds = pool(weed, MOST, weed);
	const tomatoShape = tomato();
	const tomatoes = pool(tomatoShape, MOST * TOMATO_HITS.length, tomatoShape);
	const splatShape = splat();
	const splats = pool(splatShape, MOST * SPLATS.length, splatShape);
	const juice = pool(
		painted(new THREE.IcosahedronGeometry(0.035, 0), TOMATO),
		MOST * JUICE.drops * 2,
	);
	const melonShape = melonHalf();
	// Two halves for each: falling face to face as a whole, then one worn and one rolling off.
	const melons = pool(melonShape, MOST * 2, melonShape);
	const pools = [
		stars,
		smoke,
		flash,
		balloons,
		drops,
		springs,
		trail,
		pies,
		creams,
		dollops,
		weeds,
		tomatoes,
		splats,
		juice,
		melons,
	];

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

	// Made once, as everything here: a body's frame, and a piece's in it.
	const placed = new THREE.Matrix4();
	const piece = new THREE.Matrix4();
	const tipping = new THREE.Matrix4();
	const framed = new THREE.Matrix4();
	const moved = new THREE.Matrix4();
	const spin = new THREE.Matrix4();
	const bodyAt = new THREE.Vector3();
	const bodyTurn = new THREE.Quaternion();
	const bodySize = new THREE.Vector3();
	const bodyTilt = new THREE.Euler();
	const faceAt = new THREE.Vector3();
	const way = new THREE.Vector3();

	/**
	 * Writes where `pose` draws its body into `out`, in the body's own units, as the avatars' meshes
	 * place it (`avatars/meshes.ts`): turned and sized, tipped over and squashed about its middle,
	 * then leaning and rolling, so that what's on its face stays there whatever the stunt does.
	 */
	const bodyOf = (pose: Readonly<Pose>, out: THREE.Matrix4): THREE.Matrix4 => {
		out.compose(
			bodyAt.set(pose.x, pose.y, pose.z),
			bodyTurn.setFromAxisAngle(UP, pose.facing),
			bodySize.setScalar(SCALE * pose.scale),
		);
		if (pose.tip !== 0 || pose.squash !== 0) {
			const wide = 1 + pose.squash / 2;
			tipping
				.makeTranslation(0, PIVOT, 0)
				.multiply(piece.makeRotationX(pose.tip))
				.multiply(piece.makeTranslation(0, -PIVOT, 0))
				.multiply(piece.makeScale(wide, 1 - pose.squash, wide));
			out.multiply(tipping);
		}
		bodyTilt.set(pose.lean, 0, pose.sway);
		piece.compose(
			bodyAt.set(0, pose.hop, 0),
			bodyTurn.setFromEuler(bodyTilt),
			bodySize.set(1, 1, 1),
		);
		return out.multiply(piece);
	};

	/** Draws the next of `p` where `matrix` puts it, moved `dx`, `dy` and `dz` metres on the plaza. */
	const putAt = (p: Pool, matrix: THREE.Matrix4, dx = 0, dy = 0, dz = 0): void => {
		if (p.count >= p.mesh.instanceMatrix.count) return;
		moved.copy(matrix);
		moved.elements[12] += dx;
		moved.elements[13] += dy;
		moved.elements[14] += dz;
		p.mesh.setMatrixAt(p.count++, moved);
	};

	/**
	 * Where the pie's plate is on the face, in the body's own units, `t` seconds in, from its hit to
	 * its dropping off, `s` times its size: squashed onto the face as it hits, then sliding down it,
	 * its top peeling off.
	 */
	const plateOnFace = (t: number, s: number, out: THREE.Matrix4): THREE.Matrix4 => {
		const hitFor = Math.max(0, t - PIE_AT.hit);
		const squashing = 1 - Math.exp(-25 * hitFor);
		const deep = mix(1, PLATE.squashed, squashing) * s;
		const wide = (1 + PLATE.wider * squashing) * s;
		const u = clamp01((t - PIE_AT.slide) / PIE.slide);
		out.makeRotationX(PLATE.peel * u * u);
		out.scale(bodySize.set(wide, wide, deep));
		return out.setPosition(0, ON_FACE.up - PLATE.slide * u * u, ON_FACE.out + 0.03 * u);
	};

	/**
	 * A pie in the face, `t` seconds in: thrown from before them and to their side, flat with its
	 * cream up, along an arc into their face, turning its cream to it as it comes; its plate stuck
	 * there a beat, sliding down and dropping off, tumbling; the cream it splatters as it hits, the
	 * cream it leaves on the face, and that cream shaken off at the end. With less motion, only the
	 * cream on the face, all along.
	 */
	const pie = (t: number, pose: Readonly<Pose>, weight: number): void => {
		const { hit, drop, shake, settle } = PIE_AT;
		bodyOf(pose, placed);
		if (reducedMotion || (t >= hit && t < settle)) {
			// Shrinking into the face as it's shaken off, about the face's middle, inside the head.
			const k =
				(reducedMotion ? 1 : clamp01((t - hit) / 0.06) * (1 - smooth01((t - shake) / PIE.shake))) *
				weight;
			piece.makeScale(k, k, k).setPosition(0, ON_FACE.up * (1 - k), FACE_INSIDE * (1 - k));
			putAt(creams, framed.multiplyMatrices(placed, piece));
		}
		if (reducedMotion) return;
		faceAt.set(0, ON_FACE.up, ON_FACE.out).applyMatrix4(placed);
		if (t < hit) {
			// Thrown from before them, to their side and higher, turning a little as it flies.
			const u = t / hit;
			const round = pose.facing + THROW.round;
			const from = {
				x: faceAt.x + Math.sin(round) * THROW.out,
				y: faceAt.y + THROW.up,
				z: faceAt.z + Math.cos(round) * THROW.out,
			};
			const now = arcAt(from, faceAt, THROW.peak, u);
			plateOnFace(hit, weight, piece);
			// Flat, its cream and cherry up, as a pie is carried, turning its cream to the face as it
			// comes, and spinning a little as it flies.
			piece.multiply(spin.makeRotationX((Math.PI / 2) * (1 - smooth01((u - 0.4) / 0.6))));
			piece.multiply(spin.makeRotationZ(1.2 * (1 - u)));
			framed.multiplyMatrices(placed, piece);
			putAt(pies, framed, now.x - faceAt.x, now.y - faceAt.y, now.z - faceAt.z);
		} else if (t < drop + PLATE.fall) {
			// Stuck on, sliding down, then dropping off, tumbling forward and shrinking away as it falls.
			const d = Math.max(0, t - drop);
			const gone = 1 - smooth01((d - (PLATE.fall - 0.12)) / 0.12);
			plateOnFace(Math.min(t, drop), weight * gone, piece);
			if (d > 0) piece.multiply(spin.makeRotationX(5 * d));
			framed.multiplyMatrices(placed, piece);
			const forward = 0.6 * d;
			putAt(
				pies,
				framed,
				Math.sin(pose.facing) * forward,
				-(GRAVITY / 2) * d * d,
				Math.cos(pose.facing) * forward,
			);
		}
		// The cream splattering off round the plate as it hits.
		const s = t - hit;
		if (s >= 0 && s < SPLATTER.life) {
			for (let i = 0; i < SPLATTER.dollops; i++) {
				const k = ((i * 7) % SPLATTER.dollops) / SPLATTER.dollops;
				const a = (TAU * i) / SPLATTER.dollops + 0.3;
				way.set(Math.cos(a), Math.sin(a), 0.6).transformDirection(placed);
				const speed = SPLATTER.out * (0.6 + 0.8 * k);
				const dollop = {
					x: faceAt.x + way.x * speed * s,
					y: faceAt.y + way.y * speed * s - (GRAVITY / 2) * s * s,
					z: faceAt.z + way.z * speed * s,
				};
				put(dollops, dollop, (1 - (0.5 * s) / SPLATTER.life) * weight);
			}
		}
		// The cream flung off to either side as they shake it off.
		const q = t - shake;
		if (q >= 0 && q < PIE.shake + SHAKEN.life) {
			for (let i = 0; i < SHAKEN.dollops; i++) {
				const qi = q - (i * PIE.shake) / SHAKEN.dollops;
				if (qi < 0 || qi >= SHAKEN.life) continue;
				const side = pose.facing + (i % 2 === 0 ? 1 : -1) * (Math.PI / 2 + 0.25 * ((i % 3) - 1));
				const dollop = {
					x: faceAt.x + Math.sin(side) * SHAKEN.out * qi,
					y: faceAt.y + SHAKEN.up * qi - (GRAVITY / 2) * qi * qi,
					z: faceAt.z + Math.cos(side) * SHAKEN.out * qi,
				};
				put(dollops, dollop, 0.8 * weight);
			}
		}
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

	/** Where splat `i` sticks on the body, in its own units, `k` times its size: on its surface. */
	const splatOn = (i: number, k: number, out: THREE.Matrix4): THREE.Matrix4 => {
		const [across, up] = SPLATS[i] ?? [0, 0];
		const { ahead, way } = onSurface(across, up);
		out.makeRotationY(way);
		out.scale(bodySize.setScalar(SPLAT_SIZE * k));
		return out.setPosition(across + Math.sin(way) * 0.01, up, ahead + Math.cos(way) * 0.01);
	};
	const hitAt = new THREE.Vector3();

	/**
	 * Tomatoes thrown at one, `t` seconds in: each from the camera's side, as from an audience
	 * before them, low and to a side, along an arc onto where it hits, tumbling; a red splat stuck
	 * there from then, those on the face wiped off as it wipes it and the rest gone as it settles; and
	 * a few drops of juice splashing off each hit. With less motion, only the splats, all along.
	 */
	const tomatoesAt = (t: number, pose: Readonly<Pose>, weight: number, eye: Spot3): void => {
		bodyOf(pose, placed);
		for (let i = 0; i < SPLATS.length; i++) {
			const hit = TOMATO_HITS[i] ?? 0;
			const up = SPLATS[i]?.[1] ?? 0;
			const gone =
				up >= FACE_FROM
					? smooth01((t - TOMATOES_AT.wipe) / TOMATOES.wipe)
					: smooth01((t - TOMATOES_AT.settle) / (0.8 * TOMATOES.settle));
			const k = reducedMotion
				? 1
				: t < hit
					? 0
					: Math.min(1.15, (t - hit) / 0.06) * (1 - 0.15 * clamp01((t - hit - 0.06) / 0.1));
			const shown = k * (reducedMotion ? 1 : 1 - gone) * weight;
			if (shown > 0) putAt(splats, framed.multiplyMatrices(placed, splatOn(i, shown, piece)));
		}
		if (reducedMotion) return;
		// The camera's side of them, from before them: halfway between the way they face and the
		// camera, so that a tomato never flies through them to their face.
		const fx = Math.sin(pose.facing);
		const fz = Math.cos(pose.facing);
		const ex = eye.x - pose.x;
		const ez = eye.z - pose.z;
		const toEye = Math.hypot(ex, ez) || 1;
		let wx = fx + ex / toEye;
		let wz = fz + ez / toEye;
		const both = Math.hypot(wx, wz);
		if (both < 0.3) {
			wx = fz;
			wz = -fx;
		} else {
			wx /= both;
			wz /= both;
		}
		for (let i = 0; i < SPLATS.length; i++) {
			const thrown = TOMATOES.thrown[i] ?? 0;
			const hit = TOMATO_HITS[i] ?? 0;
			const [across, up] = SPLATS[i] ?? [0, 0];
			const { ahead } = onSurface(across, up);
			hitAt.set(across, up, ahead).applyMatrix4(placed);
			if (t >= thrown && t < hit) {
				const u = (t - thrown) / TOMATOES.fly;
				const side = VOLLEY.sides[i] ?? 0;
				const from = {
					x: hitAt.x + wx * VOLLEY.out + wz * side,
					y: hitAt.y - VOLLEY.low,
					z: hitAt.z + wz * VOLLEY.out - wx * side,
				};
				put(tomatoes, arcAt(from, hitAt, VOLLEY.peak, u), TOMATO_SIZE * weight, 5 * u, 3 * u, 0);
			}
			// The juice, splashing off it across the body.
			const s = t - hit;
			if (s < 0 || s >= JUICE.life) continue;
			for (let d = 0; d < JUICE.drops; d++) {
				const a = (TAU * d) / JUICE.drops + i;
				way.set(Math.cos(a), Math.sin(a), 0.8).transformDirection(placed);
				const drop = {
					x: hitAt.x + way.x * JUICE.out * s,
					y: hitAt.y + way.y * JUICE.out * s - (GRAVITY / 2) * s * s,
					z: hitAt.z + way.z * JUICE.out * s,
				};
				put(juice, drop, (1 - s / JUICE.life) * weight);
			}
		}
	};

	/**
	 * A watermelon on one's head, `t` seconds in, where they were as it started: falling whole from
	 * over their head, its two halves face to face, and squashed on it as it hits; split, one half
	 * turning dome up onto their head, cocked, a helmet over what they wore there, and the other
	 * thrown off to their right, landing cut face up before them and rocking there; and both going
	 * as the stunt ends, the helmet lifting off. With less motion, only the helmet, still, all along.
	 */
	const melon = (t: number, pose: Readonly<Pose>, from: Place, weight: number): void => {
		const { hit, split, off } = WATERMELON_AT;
		const going = reducedMotion ? 0 : smooth01((t - off) / WATERMELON.off);
		const k = (1 - going) * weight;
		// Gone a little before nothing: an ink line is as thick however small what it outlines, so that
		// a speck of it would stay.
		if (k < MELON.gone) return;
		if (reducedMotion || t >= split) {
			const { round, tall, at, cocked, lift } = MELON.helmet;
			bodyOf(pose, placed);
			const on = reducedMotion ? 1 : smooth01((t - split) / 0.1);
			piece.makeRotationZ(mix(-Math.PI / 2, cocked, on));
			piece.scale(size.set(round * k, tall * k, round * k));
			piece.setPosition(0, at + lift * going * going, 0);
			putAt(melons, framed.multiplyMatrices(placed, piece));
		}
		if (reducedMotion) return;
		if (t < split) {
			// Whole, as two halves face to face across them, spinning a little as it falls.
			const u = Math.min(1, t / hit);
			const squashed = t < hit ? 1 : 0.8;
			const top = onBody(pose, HEAD_TOP + MELON.round * squashed);
			for (const side of [-1, 1] as const) {
				piece.makeRotationY(pose.facing + 1.2 * (1 - u));
				piece.multiply(spin.makeRotationZ((side * Math.PI) / 2));
				piece.scale(
					size.set(MELON.round * weight, MELON.tall * weight * squashed, MELON.round * weight),
				);
				piece.setPosition(top.x, top.y + MELON.from * (1 - u * u), top.z);
				putAt(melons, piece);
			}
			return;
		}
		// The other half, thrown off to their right, landing cut face up before them, and rocking.
		const { ahead, side, peak, flight, rock } = MELON.rolls;
		const seated = SEATS.some((seat) => Math.hypot(seat.x - from.x, seat.z - from.z) < POUF.top);
		const floor = seated ? TABLE.top : 0;
		const sin = Math.sin(from.facing);
		const cos = Math.cos(from.facing);
		const end = {
			x: from.x + sin * ahead - cos * side,
			y: floor + MELON.tall,
			z: from.z + cos * ahead + sin * side,
		};
		const u = Math.min(1, (t - split) / flight);
		const start = onBody(pose, HEAD_TOP + MELON.round);
		const now = arcAt(start, end, peak, u);
		const landed = Math.max(0, t - split - flight);
		const rocking = rock * Math.sin(TAU * 2.5 * landed) * Math.exp(-4 * landed);
		piece.makeRotationY(from.facing);
		// From its dome toward their right, over once as it flies, to its dome down.
		piece.multiply(spin.makeRotationZ(mix(Math.PI / 2, Math.PI + TAU, u) + rocking));
		piece.scale(size.set(MELON.round * k, MELON.tall * k, MELON.round * k));
		piece.setPosition(now.x, now.y, now.z);
		putAt(melons, piece);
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
					case 'pie':
						pie(r.t, pose, r.weight);
						break;
					case 'crickets':
						if (r.from === null) break;
						spotlight(r.t, r.from, r.weight);
						tumbling(r.t, r.from, r.weight);
						break;
					case 'tomatoes':
						tomatoesAt(r.t, pose, r.weight, eyeAt);
						break;
					case 'watermelon':
						if (r.from !== null) melon(r.t, pose, r.from, r.weight);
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
