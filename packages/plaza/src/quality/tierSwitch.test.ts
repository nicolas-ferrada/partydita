import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { markHull } from '../kit/marks';
import { createTierSwitch } from './tierSwitch';
import { TIERS, type TierSettings } from './tiers';

function scene() {
	const root = new THREE.Group();
	const sun = new THREE.DirectionalLight();
	sun.castShadow = true;
	const mesh = new THREE.Mesh();
	const hulls = [markHull(new THREE.Mesh()), markHull(new THREE.Mesh())];
	const nested = new THREE.Group();
	nested.add(hulls[1] ?? new THREE.Mesh());
	root.add(sun, mesh, hulls[0] ?? new THREE.Mesh(), nested);
	const drawn: number[] = [];
	const avatars = { drawAtMost: (count: number) => drawn.push(count) };
	const dressings: string[] = [];
	const dressing = { fit: (tier: TierSettings) => dressings.push(tier.dressing) };
	return { root, scene: root, sun, mesh, hulls, drawn, avatars, dressing, dressings };
}

describe('createTierSwitch', () => {
	it("puts each tier's shadow, outlines, avatars and dressing on the scene, and back", () => {
		const s = scene();
		const tiers = createTierSwitch(s);
		tiers.apply(TIERS.low);
		expect(s.sun.castShadow).toBe(TIERS.low.shadows);
		expect(s.hulls.map((h) => h.visible)).toEqual([TIERS.low.outlines, TIERS.low.outlines]);
		expect(s.mesh.visible).toBe(true);
		tiers.apply(TIERS.high);
		expect(s.sun.castShadow).toBe(true);
		expect(s.hulls.map((h) => h.visible)).toEqual([true, true]);
		expect(s.drawn).toEqual([TIERS.low.avatars, TIERS.high.avatars]);
		expect(s.dressings).toEqual(['few', 'whole']);
	});

	it('compiles the scene as the other tiers draw it, and puts it back as it was', () => {
		const s = scene();
		const tiers = createTierSwitch(s);
		tiers.apply(TIERS.low);
		const seen: string[] = [];
		tiers.warm(() => seen.push(`${s.sun.castShadow} ${s.hulls.map((h) => h.visible).join(' ')}`));
		expect(seen).toEqual([`${!TIERS.low.shadows} true true`]);
		expect(s.sun.castShadow).toBe(TIERS.low.shadows);
		expect(s.hulls.map((h) => h.visible)).toEqual([TIERS.low.outlines, TIERS.low.outlines]);
	});

	it('puts the scene back even when compiling fails', () => {
		const s = scene();
		const tiers = createTierSwitch(s);
		tiers.apply(TIERS.high);
		expect(() =>
			tiers.warm(() => {
				throw new Error('lost context');
			}),
		).toThrow();
		expect(s.sun.castShadow).toBe(true);
	});
});
