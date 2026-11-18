import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { restPose, type Pose } from '../avatars/pose';
import { createMaterials } from '../kit/materials';
import { createOutline } from '../outline';
import { buildStuntEffects } from './effects';
import type { StuntMove } from './list';
import { LAUNCH, type Place } from './motion';
import type { PlayingStunt } from './play';

/** Each effect's mesh, in the order they're built: stars, smoke, flash, balloons, drops. */
const KINDS = ['stars', 'smoke', 'flash', 'balloons', 'drops'] as const;

function build(reducedMotion = false, tier: 'high' | 'low' = 'high') {
	const effects = buildStuntEffects(
		{ materials: createMaterials(), outline: createOutline(), reducedMotion },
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
	return { effects, drawn, meshOf: (kind: (typeof KINDS)[number]) => byKind.get(kind) };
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
});
const poseOf = (avatar: number) => (avatar === 3 ? POSE : undefined);
const EYE = { x: 1, z: 12 };

describe('buildStuntEffects', () => {
	it('draws nothing while no stunt plays', () => {
		const { effects, drawn } = build();
		effects.update([], poseOf, EYE);
		for (const kind of KINDS) expect(drawn(kind), kind).toBe(0);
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
		const landed = LAUNCH.wind + LAUNCH.fly + 0.1;
		effects.update([playing({ stunt: 'launched', to: 'fountain' }, landed)], poseOf, EYE);
		expect(drawn('drops')).toBeGreaterThan(5);
		effects.update([playing({ stunt: 'launched', to: 'rim' }, landed)], poseOf, EYE);
		expect(drawn('drops')).toBe(0);
	});

	it('draws no water and less smoke on the lowest tier', () => {
		const { effects, drawn } = build(false, 'low');
		effects.update(
			[playing({ stunt: 'launched', to: 'fountain' }, LAUNCH.wind + LAUNCH.fly + 0.1)],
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
				playing({ stunt: 'launched', to: 'fountain' }, LAUNCH.wind + LAUNCH.fly + 0.1),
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
