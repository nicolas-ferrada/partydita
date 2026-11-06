// Puts a tier's settings on one plaza's scene: the sun's shadow, the ink outlines and how many
// avatars are drawn. Each is switched in place, so nothing is rebuilt and nothing moves.
import type * as THREE from 'three';
import { isHull } from '../kit/marks';
import type { TierSettings } from './tiers';

export interface TierTargets {
	/** The whole scene, built: every ink hull in it is found once. */
	readonly scene: THREE.Object3D;
	/** The light that casts the plaza's one shadow. */
	readonly sun: THREE.Light;
	readonly avatars: { drawAtMost(count: number): void };
}

export interface TierSwitch {
	/** Puts `tier`'s settings on the scene. */
	apply(tier: TierSettings): void;
	/**
	 * Calls `compile` with the scene as the other tiers draw it, every ink line shown and the
	 * shadow switched, and puts it back as it was right after. three.js keeps each material's
	 * programs, so a later switch finds them ready rather than stall a frame compiling them.
	 */
	warm(compile: () => void): void;
}

export function createTierSwitch({ scene, sun, avatars }: TierTargets): TierSwitch {
	const hulls: THREE.Object3D[] = [];
	scene.traverse((object) => {
		if (isHull(object)) hulls.push(object);
	});
	return {
		apply(tier) {
			// Without a light that casts one, three.js draws no shadow map, and its lit materials take
			// programs that sample none.
			sun.castShadow = tier.shadows;
			// Hidden rather than taken out: their materials stay compiled, for when they're back.
			for (const hull of hulls) hull.visible = tier.outlines;
			avatars.drawAtMost(tier.avatars);
		},
		warm(compile) {
			const shadows = sun.castShadow;
			const shown = hulls.map((hull) => hull.visible);
			sun.castShadow = !shadows;
			for (const hull of hulls) hull.visible = true;
			try {
				compile();
			} finally {
				sun.castShadow = shadows;
				hulls.forEach((hull, i) => (hull.visible = shown[i] ?? true));
			}
		},
	};
}
