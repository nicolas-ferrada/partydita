import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { markHull } from '../kit/marks';
import { createTierSwitch } from './tierSwitch';
import { TIERS } from './tiers';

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
	return { root, sun, mesh, hulls, drawn, avatars };
}

describe('createTierSwitch', () => {
	it("puts each tier's shadow, outlines and avatars on the scene, and back", () => {
		const s = scene();
		const tiers = createTierSwitch({ scene: s.root, sun: s.sun, avatars: s.avatars });
		tiers.apply(TIERS.low);
		expect(s.sun.castShadow).toBe(TIERS.low.shadows);
		expect(s.hulls.map((h) => h.visible)).toEqual([TIERS.low.outlines, TIERS.low.outlines]);
		expect(s.mesh.visible).toBe(true);
		tiers.apply(TIERS.high);
		expect(s.sun.castShadow).toBe(true);
		expect(s.hulls.map((h) => h.visible)).toEqual([true, true]);
		expect(s.drawn).toEqual([TIERS.low.avatars, TIERS.high.avatars]);
	});

	it('compiles the scene as the other tiers draw it, and puts it back as it was', () => {
		const s = scene();
		const tiers = createTierSwitch({ scene: s.root, sun: s.sun, avatars: s.avatars });
		tiers.apply(TIERS.low);
		const seen: string[] = [];
		tiers.warm(() => seen.push(`${s.sun.castShadow} ${s.hulls.map((h) => h.visible).join(' ')}`));
		expect(seen).toEqual([`${!TIERS.low.shadows} true true`]);
		expect(s.sun.castShadow).toBe(TIERS.low.shadows);
		expect(s.hulls.map((h) => h.visible)).toEqual([TIERS.low.outlines, TIERS.low.outlines]);
	});

	it('puts the scene back even when compiling fails', () => {
		const s = scene();
		const tiers = createTierSwitch({ scene: s.root, sun: s.sun, avatars: s.avatars });
		tiers.apply(TIERS.high);
		expect(() =>
			tiers.warm(() => {
				throw new Error('lost context');
			}),
		).toThrow();
		expect(s.sun.castShadow).toBe(true);
	});
});
