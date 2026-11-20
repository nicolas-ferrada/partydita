import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { restPose, type Pose } from '../avatars/pose';
import { createMaterials } from '../kit/materials';
import type { SharedTextures } from '../kit/sharedTextures';
import { POUF, TABLE } from '../layout';
import { createOutline } from '../outline';
import { buildLampPost } from '../props/lampPost';
import { tableOf } from '../tables';
import { buildStuntEffects } from './effects';
import type { StuntMove } from './list';
import { SCALE } from '../avatars/body';
import {
	CRICKETS,
	LAUNCH,
	launchTimes,
	PIE,
	PIE_AT,
	SPRING,
	TOMATO_HITS,
	TOMATOES,
	TOMATOES_AT,
	WATERMELON_AT,
	type Place,
	type RunBack,
} from './motion';
import type { PlayingStunt } from './play';

/**
 * Each effect's instanced mesh, in the order they're built: stars, smoke, flash, balloons, drops,
 * springs, the trail of drips, pies, the cream they leave on a face, the dollops of cream they
 * splatter, tumbleweeds, and watermelons' halves.
 */
const KINDS = [
	'stars',
	'smoke',
	'flash',
	'balloons',
	'drops',
	'springs',
	'trail',
	'pies',
	'creams',
	'dollops',
	'tumbleweeds',
	'tomatoes',
	'splats',
	'juice',
	'melons',
] as const;

/** The textures several props share, blank: the tests run without a DOM to draw them on. */
const textures: SharedTextures = {
	glow: new THREE.CanvasTexture(),
	fade: new THREE.CanvasTexture(),
	white: new THREE.CanvasTexture(),
};

function build(reducedMotion = false, tier: 'high' | 'low' = 'high') {
	const effects = buildStuntEffects(
		{ materials: createMaterials(), outline: createOutline(), reducedMotion, textures },
		tier,
	);
	// Each kind's mesh, its ink line after it where it has one.
	const byKind = new Map<string, THREE.InstancedMesh>();
	let k = 0;
	for (const o of effects.object.children) {
		if (!(o instanceof THREE.InstancedMesh)) continue;
		if (o.material instanceof THREE.ShaderMaterial) continue;
		byKind.set(KINDS[k++] ?? '', o);
	}
	/** How many of `kind` it draws now: none while hidden. */
	const drawn = (kind: (typeof KINDS)[number]): number => {
		const mesh = byKind.get(kind);
		return mesh?.visible ? mesh.count : 0;
	};
	/** The spotlights, each a mesh of its own. */
	const spotlights = effects.object.children.filter(
		(o): o is THREE.Mesh => o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh),
	);
	/** How many spotlights it draws now. */
	const lit = (): number => spotlights.filter((o) => o.visible).length;
	return {
		effects,
		drawn,
		lit,
		spotlights,
		meshOf: (kind: (typeof KINDS)[number]) => byKind.get(kind),
	};
}

const POSE: Pose = { ...restPose(), x: 1, y: 0, z: 4 };
const FROM: Place = { x: 1, y: 0, z: 4, facing: 0 };
const playing = (move: StuntMove, t: number, weight = 1): PlayingStunt => ({
	avatar: 3,
	move,
	t,
	weight,
	from: FROM,
	shownTo: null,
	back: null,
	watching: null,
});
const poseOf = (avatar: number) => (avatar === 3 ? POSE : undefined);
/** A seat at the games' table, on its pouf. */
const SEAT = tableOf('games').seats[0] ?? { x: 0, z: 0, facing: 0, height: 0.16 };
const EYE = { x: 1, z: 12 };

describe('buildStuntEffects', () => {
	it('draws nothing while no stunt plays', () => {
		const { effects, drawn } = build();
		effects.update([], poseOf, EYE);
		for (const kind of KINDS) expect(drawn(kind), kind).toBe(0);
	});

	it('holds its pieces under its name, where the performance check finds them to count them', () => {
		const { effects, meshOf } = build();
		expect(effects.object.name).toBe('stunts');
		for (const kind of KINDS) expect(meshOf(kind)?.parent, kind).toBe(effects.object);
	});

	it('flashes a scorched one, then puffs smoke over its head', () => {
		const { effects, drawn } = build();
		effects.update([playing({ stunt: 'scorched' }, 0.1)], poseOf, EYE);
		expect(drawn('flash')).toBe(1);
		effects.update([playing({ stunt: 'scorched' }, 0.6)], poseOf, EYE);
		expect(drawn('flash')).toBe(0);
		expect(drawn('smoke')).toBeGreaterThan(1);
	});

	it('circles a dizzy head with stars, a floating hand with a balloon', () => {
		const { effects, drawn } = build();
		effects.update(
			[playing({ stunt: 'dizzy' }, 1), { ...playing({ stunt: 'floated' }, 1.5), avatar: 3 }],
			poseOf,
			EYE,
		);
		expect(drawn('stars')).toBe(3);
		expect(drawn('balloons')).toBe(1);
	});

	it('splashes water up out of the fountain as a launch lands in it, and none onto its rim', () => {
		const { effects, drawn } = build();
		const landed = launchTimes('fountain').land + 0.1;
		effects.update([playing({ stunt: 'launched', to: 'fountain' }, landed)], poseOf, EYE);
		expect(drawn('drops')).toBeGreaterThan(5);
		effects.update([playing({ stunt: 'launched', to: 'rim' }, landed)], poseOf, EYE);
		expect(drawn('drops')).toBe(0);
	});

	it('pops a spring out of the pouf a launch sets off from, under them, then wobbles and sinks it back', () => {
		const { effects, drawn, meshOf } = build();
		const seat = SEAT;
		const from: Place = { x: seat.x, y: seat.height, z: seat.z, facing: seat.facing };
		const launch = (t: number): PlayingStunt => ({
			...playing({ stunt: 'launched', to: 'rim' }, t),
			from,
		});
		const { pop, off } = launchTimes('rim');
		// Nothing of it as they sit and sink in.
		effects.update([launch(pop - 0.05)], poseOf, EYE);
		expect(drawn('springs')).toBe(0);
		// Out of the pouf's top, under them, as it throws them.
		effects.update([launch(off - 0.01)], poseOf, EYE);
		expect(drawn('springs')).toBe(1);
		const at = new THREE.Vector3();
		const tall = new THREE.Vector3();
		const matrix = new THREE.Matrix4();
		meshOf('springs')?.getMatrixAt(0, matrix);
		matrix.decompose(at, new THREE.Quaternion(), tall);
		expect(at.x).toBeCloseTo(seat.x, 6);
		expect(at.z).toBeCloseTo(seat.z, 6);
		expect(at.y).toBeCloseTo(POUF.high, 6);
		expect(at.y + tall.y).toBeCloseTo(seat.height + SPRING.reach, 1);
		// Still out a little after they've gone, wobbling, and back in the pouf a second later.
		effects.update([launch(off + 0.3)], poseOf, EYE);
		expect(drawn('springs')).toBe(1);
		effects.update([launch(off + 1.2)], poseOf, EYE);
		expect(drawn('springs')).toBe(0);
		// And with less motion, none.
		const still = build(true);
		still.effects.update([launch(off - 0.01)], poseOf, EYE);
		expect(still.drawn('springs')).toBe(0);
	});

	it('drips off one running back wet, with a short trail that fades, and none off one dry', () => {
		const { effects, drawn } = build();
		const back: RunBack = {
			route: [
				{ x: 5, z: 4 },
				{ x: 5, z: 4.5 },
				{ x: 5, z: 12 },
			],
			time: 2,
		};
		const running = (to: 'fountain' | 'rim', s: number): PlayingStunt => ({
			...playing({ stunt: 'launched', to }, launchTimes(to).back + s),
			back,
		});
		// Wet, a second in: drops falling off them, and spots on the ground behind them.
		effects.update([running('fountain', 1)], poseOf, EYE);
		expect(drawn('drops')).toBeGreaterThan(0);
		const spots = drawn('trail');
		expect(spots).toBeGreaterThan(3);
		// Those it left a while ago are gone: no more than it leaves while one fades.
		effects.update([running('fountain', 1.9)], poseOf, EYE);
		const speed = 8 / back.time;
		expect(drawn('trail')).toBeLessThanOrEqual(Math.ceil((speed * 1.2) / 0.45) + 1);
		// Gone once they're back and settled.
		effects.update([running('fountain', back.time + LAUNCH.settle)], poseOf, EYE);
		expect(drawn('trail')).toBe(0);
		// From the rim, dry: none.
		effects.update([running('rim', 1)], poseOf, EYE);
		expect(drawn('trail')).toBe(0);
		expect(drawn('drops')).toBe(0);
		// Nor on the lowest tier, which draws no water.
		const low = build(false, 'low');
		low.effects.update([running('fountain', 1)], poseOf, EYE);
		expect(low.drawn('trail')).toBe(0);
	});

	it('throws a pie into a face, sticks it there, slides it down and drops it, leaving cream', () => {
		const { effects, drawn, meshOf } = build();
		const pie = (t: number): PlayingStunt => playing({ stunt: 'pie' }, t);
		const where = (kind: (typeof KINDS)[number]) => {
			const matrix = new THREE.Matrix4();
			meshOf(kind)?.getMatrixAt(0, matrix);
			return new THREE.Vector3().setFromMatrixPosition(matrix);
		};
		// Where it sticks: before the face, the body facing +z from (1, 0, 4).
		const face = new THREE.Vector3(1, 0.42 * SCALE, 4 + 0.4 * SCALE);
		// Thrown from a couple of metres before them and to a side, higher than the face.
		effects.update([pie(0)], poseOf, EYE);
		expect(drawn('pies')).toBe(1);
		expect(drawn('creams')).toBe(0);
		const from = where('pies');
		expect(from.distanceTo(face)).toBeGreaterThan(2);
		expect(from.z).toBeGreaterThan(face.z);
		expect(from.y).toBeGreaterThan(face.y);
		// On the face as it hits, the cream with it, splattering.
		effects.update([pie(PIE_AT.hit + 0.05)], poseOf, EYE);
		expect(where('pies').distanceTo(face)).toBeLessThan(0.01);
		expect(drawn('creams')).toBe(1);
		expect(drawn('dollops')).toBeGreaterThan(5);
		// Slid down the face, then dropping off below it, and gone.
		effects.update([pie(PIE_AT.drop - 0.01)], poseOf, EYE);
		expect(where('pies').y).toBeLessThan(face.y - 0.2);
		effects.update([pie(PIE_AT.drop + 0.25)], poseOf, EYE);
		expect(where('pies').y).toBeLessThan(face.y - 0.4);
		effects.update([pie(PIE_AT.drop + 0.5)], poseOf, EYE);
		expect(drawn('pies')).toBe(0);
		// The cream stays on the face, deadpan, until it's shaken off, flying off to their sides.
		effects.update([pie(PIE_AT.shake - 0.01)], poseOf, EYE);
		expect(drawn('creams')).toBe(1);
		expect(drawn('dollops')).toBe(0);
		effects.update([pie(PIE_AT.shake + PIE.shake / 2)], poseOf, EYE);
		expect(drawn('dollops')).toBeGreaterThan(2);
		effects.update([pie(PIE_AT.settle + 0.01)], poseOf, EYE);
		expect(drawn('creams')).toBe(0);
	});

	it('leaves the cream on the face with less motion, all along, and throws nothing', () => {
		const { effects, drawn } = build(true);
		for (const t of [0, PIE_AT.hit + 0.05, PIE_AT.end - 0.05]) {
			effects.update([playing({ stunt: 'pie' }, t)], poseOf, EYE);
			expect(drawn('creams'), String(t)).toBe(1);
			expect(drawn('pies'), String(t)).toBe(0);
			expect(drawn('dollops'), String(t)).toBe(0);
		}
	});

	it('throws tomatoes from the camera’s side, leaving a splat where each hits, wiped off at the end', () => {
		const { effects, drawn, meshOf } = build();
		const volley = (t: number): PlayingStunt => playing({ stunt: 'tomatoes' }, t);
		const first = TOMATOES.thrown[0] ?? 0;
		const hit = TOMATO_HITS[0] ?? 0;
		// The first in flight, from the camera's side: the body faces +z from (1, 0, 4), the camera
		// further along +z, so it comes from there, lower than where it hits.
		effects.update([volley(first + 0.01)], poseOf, EYE);
		expect(drawn('tomatoes')).toBe(1);
		expect(drawn('splats')).toBe(0);
		const matrix = new THREE.Matrix4();
		meshOf('tomatoes')?.getMatrixAt(0, matrix);
		const from = new THREE.Vector3().setFromMatrixPosition(matrix);
		expect(from.z).toBeGreaterThan(POSE.z + 2);
		expect(from.y).toBeLessThan(0.5 * SCALE);
		// As it hits, its splat sticks on the body's front, and juice splashes off it.
		effects.update([volley(hit + 0.05)], poseOf, EYE);
		expect(drawn('splats')).toBe(1);
		expect(drawn('juice')).toBeGreaterThan(3);
		meshOf('splats')?.getMatrixAt(0, matrix);
		const stuck = new THREE.Vector3().setFromMatrixPosition(matrix);
		expect(stuck.z).toBeGreaterThan(POSE.z + 0.2 * SCALE);
		expect(stuck.y).toBeGreaterThan(0.45 * SCALE);
		// Every one in by the last hit, then those on the face wiped off, and the rest as it settles.
		effects.update([volley((TOMATO_HITS.at(-1) ?? 0) + 0.1)], poseOf, EYE);
		expect(drawn('splats')).toBe(TOMATO_HITS.length);
		expect(drawn('tomatoes')).toBe(0);
		effects.update([volley(TOMATOES_AT.settle)], poseOf, EYE);
		expect(drawn('splats')).toBeGreaterThan(0);
		expect(drawn('splats')).toBeLessThan(TOMATO_HITS.length);
		effects.update([volley(TOMATOES_AT.end - 0.001)], poseOf, EYE);
		expect(drawn('splats')).toBe(0);
	});

	it('never throws a tomato through them from behind: the camera behind them, from their side', () => {
		const { effects, meshOf } = build();
		const behind = { x: 1, z: -8 };
		effects.update(
			[playing({ stunt: 'tomatoes' }, (TOMATOES.thrown[0] ?? 0) + 0.01)],
			poseOf,
			behind,
		);
		const matrix = new THREE.Matrix4();
		meshOf('tomatoes')?.getMatrixAt(0, matrix);
		const from = new THREE.Vector3().setFromMatrixPosition(matrix);
		expect(from.z).toBeGreaterThan(POSE.z - 0.5);
	});

	it('leaves the splats on with less motion, all along, and throws nothing', () => {
		const { effects, drawn } = build(true);
		for (const t of [0, 0.5, TOMATOES_AT.end - 0.05]) {
			effects.update([playing({ stunt: 'tomatoes' }, t)], poseOf, EYE);
			expect(drawn('splats'), String(t)).toBe(TOMATO_HITS.length);
			expect(drawn('tomatoes'), String(t)).toBe(0);
			expect(drawn('juice'), String(t)).toBe(0);
		}
	});

	it('draws no water and less smoke on the lowest tier', () => {
		const { effects, drawn } = build(false, 'low');
		effects.update(
			[playing({ stunt: 'launched', to: 'fountain' }, launchTimes('fountain').land + 0.1)],
			poseOf,
			EYE,
		);
		expect(drawn('drops')).toBe(0);
		effects.update([playing({ stunt: 'scorched' }, 0.6)], poseOf, EYE);
		expect(drawn('smoke')).toBeLessThanOrEqual(2);
	});

	it('flashes, puffs and splashes nothing with less motion, its stars and balloon held still', () => {
		const { effects, drawn, meshOf } = build(true);
		effects.update(
			[
				playing({ stunt: 'scorched' }, 0.1),
				playing({ stunt: 'dizzy' }, 0.5),
				playing({ stunt: 'floated' }, 0.1),
				playing({ stunt: 'launched', to: 'fountain' }, launchTimes('fountain').land + 0.1),
			],
			poseOf,
			EYE,
		);
		expect(drawn('flash')).toBe(0);
		expect(drawn('smoke')).toBe(0);
		expect(drawn('drops')).toBe(0);
		expect(drawn('stars')).toBe(3);
		expect(drawn('balloons')).toBe(1);
		// The same a moment later: nothing moves.
		const stars = meshOf('stars');
		const before = new THREE.Matrix4();
		const after = new THREE.Matrix4();
		stars?.getMatrixAt(0, before);
		effects.update([playing({ stunt: 'dizzy' }, 1.5)], poseOf, EYE);
		stars?.getMatrixAt(0, after);
		expect(after.equals(before)).toBe(true);
	});

	it('drops a spotlight on one alone with the crickets, and closes it on them as they come back up', () => {
		const { effects, lit, spotlights } = build();
		const crickets: StuntMove = { stunt: 'crickets' };
		effects.update([playing(crickets, 0.03)], poseOf, EYE);
		expect(lit()).toBe(1);
		const dropping = spotlights[0]?.scale.y ?? 0;
		effects.update([playing(crickets, 1)], poseOf, EYE);
		const light = spotlights[0];
		expect(light?.scale.y).toBeGreaterThan(dropping);
		// Over where they sit, landing round them.
		expect(light?.position.x).toBe(FROM.x);
		expect(light?.position.z).toBe(FROM.z);
		expect(light?.position.y).toBeGreaterThan(3);
		expect(light?.scale.x).toBeGreaterThan(0.5);
		// Closed by its end.
		effects.update([playing(crickets, CRICKETS.length - 0.01)], poseOf, EYE);
		expect(lit()).toBe(0);
		// One for each alone at once, and none left over once nobody is.
		effects.update(
			[playing(crickets, 1), { ...playing(crickets, 1), from: { ...FROM, x: 4 } }],
			poseOf,
			EYE,
		);
		expect(lit()).toBe(2);
		effects.update([], poseOf, EYE);
		expect(lit()).toBe(0);
	});

	it('draws the spotlight with the program the street lamps’ glows are drawn with', () => {
		const { spotlights } = build();
		const kit = { materials: createMaterials(), outline: createOutline(), textures };
		let glow: THREE.MeshBasicMaterial | undefined;
		buildLampPost(kit as Parameters<typeof buildLampPost>[0]).traverse((o) => {
			if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial) {
				if (o.material.transparent) glow = o.material;
			}
		});
		const light = spotlights[0]?.material;
		if (!(light instanceof THREE.MeshBasicMaterial) || !glow) throw new Error('no materials');
		// What three.js picks a program by, of what could tell the two apart.
		const key = (m: THREE.MeshBasicMaterial) => ({
			map: m.map !== null,
			transparent: m.transparent,
			blending: m.blending,
			side: m.side,
			vertexColors: m.vertexColors,
			fog: m.fog,
			alphaTest: m.alphaTest,
			toneMapped: m.toneMapped,
		});
		expect(key(light)).toEqual(key(glow));
		expect(spotlights[0]).not.toBeInstanceOf(THREE.InstancedMesh);
	});

	it('rolls a tumbleweed past before one alone with the crickets, on the table’s top where they sit at it', () => {
		const { effects, drawn, meshOf } = build();
		const crickets: StuntMove = { stunt: 'crickets' };
		const where = () => {
			const matrix = new THREE.Matrix4();
			meshOf('tumbleweeds')?.getMatrixAt(0, matrix);
			return new THREE.Vector3().setFromMatrixPosition(matrix);
		};
		// None before it rolls.
		effects.update([playing(crickets, CRICKETS.roll - 0.05)], poseOf, EYE);
		expect(drawn('tumbleweeds')).toBe(0);
		// Halfway, right before one standing, on the ground.
		const half = CRICKETS.roll + CRICKETS.rolling / 2;
		effects.update([playing(crickets, half)], poseOf, EYE);
		expect(drawn('tumbleweeds')).toBe(1);
		const before = where();
		expect(before.x).toBeCloseTo(FROM.x, 1);
		expect(before.z).toBeGreaterThan(FROM.z + 0.5);
		expect(before.y).toBeGreaterThan(0.1);
		expect(before.y).toBeLessThan(0.5);
		// From one side of them to the other.
		effects.update([playing(crickets, CRICKETS.roll + 0.2)], poseOf, EYE);
		const early = where();
		effects.update([playing(crickets, CRICKETS.roll + CRICKETS.rolling - 0.2)], poseOf, EYE);
		const late = where();
		expect(Math.sign(early.x - FROM.x)).toBe(-Math.sign(late.x - FROM.x));
		// Seated at the table: on its top, before them, between them and the strip's camera.
		const from: Place = { x: SEAT.x, y: SEAT.height, z: SEAT.z, facing: SEAT.facing };
		effects.update([{ ...playing(crickets, half), from }], poseOf, EYE);
		const onTop = where();
		const out = Math.hypot(onTop.x - TABLE.centre.x, onTop.z - TABLE.centre.z);
		expect(out).toBeGreaterThan(TABLE.radius);
		expect(out).toBeLessThan(TABLE.radius + TABLE.half);
		expect(onTop.y).toBeGreaterThan(TABLE.top);
		expect(Math.hypot(onTop.x - SEAT.x, onTop.z - SEAT.z)).toBeLessThan(1);
		// Gone once it has rolled past.
		effects.update([playing(crickets, CRICKETS.roll + CRICKETS.rolling + 0.01)], poseOf, EYE);
		expect(drawn('tumbleweeds')).toBe(0);
	});

	it('draws nothing for one who only looks on at another alone with the crickets', () => {
		const { effects, drawn, lit } = build();
		const looking = { ...playing({ stunt: 'crickets' }, 1), watching: 9 };
		effects.update([looking], poseOf, EYE);
		expect(lit()).toBe(0);
		expect(drawn('tumbleweeds')).toBe(0);
	});

	it('holds the spotlight still with less motion, and rolls no tumbleweed', () => {
		const { effects, drawn, lit, spotlights } = build(true);
		const crickets: StuntMove = { stunt: 'crickets' };
		effects.update([playing(crickets, 0.02)], poseOf, EYE);
		expect(lit()).toBe(1);
		const first = spotlights[0]?.scale.clone();
		effects.update([playing(crickets, CRICKETS.roll + 0.5)], poseOf, EYE);
		expect(spotlights[0]?.scale.equals(first ?? new THREE.Vector3())).toBe(true);
		expect(drawn('tumbleweeds')).toBe(0);
		effects.update([playing(crickets, CRICKETS.length - 0.01)], poseOf, EYE);
		expect(lit()).toBe(1);
	});

	it('drops a watermelon on a head, then wears half of it there and throws the other off before them', () => {
		const { effects, drawn, meshOf } = build();
		const melon: StuntMove = { stunt: 'watermelon' };
		const from: Place = { x: SEAT.x, y: SEAT.height, z: SEAT.z, facing: SEAT.facing };
		const seated: Pose = {
			...restPose(),
			x: SEAT.x,
			y: SEAT.height,
			z: SEAT.z,
			facing: SEAT.facing,
		};
		const poseOfSeated = (avatar: number) => (avatar === 3 ? seated : undefined);
		const at = (t: number) => ({ ...playing(melon, t), from });
		const where = (i: number) => {
			const matrix = new THREE.Matrix4();
			meshOf('melons')?.getMatrixAt(i, matrix);
			return new THREE.Vector3().setFromMatrixPosition(matrix);
		};
		const headTop = SEAT.height + 0.712 * SCALE;
		// Falling whole, its two halves together, well over their head.
		effects.update([at(0.1)], poseOfSeated, EYE);
		expect(drawn('melons')).toBe(2);
		expect(where(0).y).toBeGreaterThan(headTop + 1.5);
		expect(where(0).distanceTo(where(1))).toBeLessThan(0.01);
		// Split: one half on their head, the other thrown off, landed on the table's top before them.
		effects.update([at(WATERMELON_AT.worn)], poseOfSeated, EYE);
		expect(drawn('melons')).toBe(2);
		const helmet = where(0);
		expect(Math.hypot(helmet.x - SEAT.x, helmet.z - SEAT.z)).toBeLessThan(0.1);
		expect(helmet.y).toBeGreaterThan(SEAT.height + 0.5);
		expect(helmet.y).toBeLessThan(headTop);
		const thrown = where(1);
		expect(thrown.y).toBeGreaterThan(TABLE.top);
		expect(thrown.y).toBeLessThan(TABLE.top + 0.5);
		const out = Math.hypot(thrown.x - TABLE.centre.x, thrown.z - TABLE.centre.z);
		expect(out).toBeGreaterThan(TABLE.radius - TABLE.half);
		expect(out).toBeLessThan(TABLE.radius + TABLE.half);
		// Gone by its end.
		effects.update([at(WATERMELON_AT.off + 0.36)], poseOfSeated, EYE);
		expect(drawn('melons')).toBe(0);
		// With less motion, the half on their head alone, all along.
		const still = build(true);
		still.effects.update([at(0.1)], poseOfSeated, EYE);
		expect(still.drawn('melons')).toBe(1);
		still.effects.update([at(WATERMELON_AT.off + 0.3)], poseOfSeated, EYE);
		expect(still.drawn('melons')).toBe(1);
	});

	it('draws nothing for a character the plaza no longer has, or a stunt eased all the way back', () => {
		const { effects, drawn } = build();
		effects.update(
			[{ ...playing({ stunt: 'dizzy' }, 1), avatar: 9 }, playing({ stunt: 'floated' }, 1, 0)],
			poseOf,
			EYE,
		);
		expect(drawn('stars')).toBe(0);
		expect(drawn('balloons')).toBe(0);
	});
});
