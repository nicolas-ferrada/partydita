// What stands on the table's top, the table's own little of each game and every dressing's props,
// the cloths laid over it and the lamp's pool of light on it: each stands at the top's one height,
// so that none floats over the top or sinks into it wherever the top stands.
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { placesOf } from './dressing/dressing';
import { DRESSINGS, type DressingId } from './dressings';
import { createMaterials } from './kit/materials';
import { P } from './kit/palette';
import { createSharedTextures } from './kit/sharedTextures';
import { TABLE } from './layout';
import { createOutline } from './outline';
import { buildCloth, buildGingham, wholeCloth } from './props/cloth';
import { LAMP } from './props/lamp';
import { buildPlainTop } from './props/plainTop';
import { createRetess } from './retess';
import type { SceneKit } from './sceneKit';
import { tableOf } from './tables';

/**
 * Takes any drawing call or setting and draws nothing: the props draw their textures on a 2D canvas
 * when built, and the tests run without a DOM.
 */
const anything: unknown = new Proxy(() => anything, {
	get: () => anything,
	apply: () => anything,
	set: () => true,
});
const fakeDocument = {
	createElement: () => ({ width: 0, height: 0, getContext: () => anything }),
};

const kit = (): SceneKit => ({
	materials: createMaterials(),
	textures: createSharedTextures(),
	outline: createOutline(),
	retess: createRetess(),
	onFrame: () => {},
	reducedMotion: true,
});

/** How thick a cloth over the top is at most, and how far over the top the lamp's pool lies. */
const CLOTH = 0.02;

/**
 * How far over the top a prop's foot stands at most: on a cloth, a card on a little stack, or the
 * middle of a mask tilted up toward the plaza.
 */
const FOOT = 0.04;

/** How high over the top a foot at `y` stands. */
const over = (y: number): number => y - TABLE.top;

const ids = Object.keys(DRESSINGS) as DressingId[];
const { seats } = tableOf('games');

describe("what stands on the table's top", () => {
	beforeAll(() => {
		vi.stubGlobal('document', fakeDocument);
		vi.stubGlobal('Path2D', class {});
	});
	afterAll(() => {
		vi.unstubAllGlobals();
	});

	it('lays the table’s own cloth flat on it, and its little of each game on the cloth', () => {
		const plain = new THREE.Group();
		buildPlainTop(kit(), plain);
		// The cloth first, built where it lies, and then each prop, placed on it.
		const [cloth, ...props] = plain.children;
		if (!cloth) throw new Error('No cloth');
		const { min, max } = new THREE.Box3().setFromObject(cloth, true);
		expect(over(min.y)).toBeCloseTo(0, 6);
		expect(over(max.y)).toBeLessThanOrEqual(CLOTH);
		expect(props.length).toBeGreaterThan(0);
		for (const { position } of props) {
			expect(over(position.y)).toBeGreaterThanOrEqual(over(max.y) - 1e-6);
			expect(over(position.y)).toBeLessThanOrEqual(FOOT);
		}
	});

	it.each(ids)('stands %s’s props on it, or on the cloth over it', async (id) => {
		const { props } = await DRESSINGS[id]();
		const k = kit();
		for (const { build, place } of props) {
			if (place.kind === 'at') continue;
			for (const { y, seat } of placesOf(place, seats)) {
				const foot = y + build(k, seat).position.y;
				expect(over(foot)).toBeGreaterThanOrEqual(0);
				expect(over(foot)).toBeLessThanOrEqual(FOOT);
			}
		}
	});

	it('lays the cloths and the felt flat on it', async () => {
		const k = kit();
		const felt = (await DRESSINGS.felt()).props.find(
			({ place }) => place.kind === 'at' && place.x === 0 && place.y === 0 && place.z === 0,
		);
		if (!felt) throw new Error('No felt');
		for (const [name, cloth] of [
			['a cloth', wholeCloth(k, P.teal)],
			['a cloth in parts', buildCloth(k, [{ color: P.pink, from: -TABLE.sweep, to: 0 }])],
			['a gingham', buildGingham(k, P.red)],
			['the felt', felt.build(k, 0)],
		] as const) {
			const { min, max } = new THREE.Box3().setFromObject(cloth, true);
			expect(over(min.y), name).toBeCloseTo(0, 6);
			expect(over(max.y), name).toBeGreaterThan(0);
			expect(over(max.y), name).toBeLessThanOrEqual(CLOTH);
		}
	});

	it("lights the lamp's pool just over it, over a cloth", () => {
		expect(over(LAMP.pool)).toBeGreaterThan(0);
		expect(over(LAMP.pool)).toBeLessThanOrEqual(CLOTH);
	});
});
