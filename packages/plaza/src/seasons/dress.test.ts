import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createMaterials } from '../kit/materials';
import { isHull } from '../kit/marks';
import { createSharedTextures } from '../kit/sharedTextures';
import { createOutline } from '../outline';
import { createRetess } from '../retess';
import type { SceneKit } from '../sceneKit';
import type { SkyColors } from '../world/sky';
import { createDress } from './dress';
import { SEASONS, type SeasonPiece } from './seasons';

/** Takes any drawing call or setting and draws nothing: the tests run without a DOM. */
const anything: unknown = new Proxy(() => anything, {
	get: () => anything,
	apply: () => anything,
	set: () => true,
});
const fakeDocument = {
	createElement: () => ({ width: 0, height: 0, getContext: () => anything }),
};

const PIECES = SEASONS[0]?.pieces ?? [];
const of = (kind: string): SeasonPiece => {
	const found = PIECES.find(({ piece }) => piece.kind === kind);
	if (!found) throw new Error(`No ${kind}`);
	return found;
};

/** A plaza's scene with something of its own sharing the kit, and a dress on it. */
function dressed(reducedMotion = false) {
	const kit: SceneKit = {
		materials: createMaterials(),
		textures: createSharedTextures(),
		outline: createOutline(),
		retess: createRetess(),
		onFrame: () => {},
		reducedMotion,
	};
	const scene = new THREE.Scene();
	const root = new THREE.Group();
	scene.add(root);
	// The plaza's own, which shares the kit's gradient, glow and ink with the pieces.
	const own = new THREE.Mesh(new THREE.BoxGeometry(), kit.materials.toon('#ffffff'));
	root.add(
		own,
		new THREE.Points(
			new THREE.BufferGeometry(),
			new THREE.PointsMaterial({ map: kit.textures.glow }),
		),
	);
	root.add(new THREE.Mesh(new THREE.BoxGeometry(), kit.outline.perVertexMaterial()));
	const tints: (SkyColors | null)[] = [];
	const sky = {
		mesh: new THREE.Mesh(),
		resize: () => {},
		tint: (colors: SkyColors | null) => void tints.push(colors),
		setNight: () => {},
	};
	const dress = createDress({ kit, scene, parent: root, sky, pause: () => Promise.resolve() });
	return { kit, scene, root, dress, tints };
}

/** Every geometry, material and texture under `root`. */
function held(root: THREE.Object3D): Set<THREE.EventDispatcher<{ dispose: object }>> {
	const things = new Set<THREE.EventDispatcher<{ dispose: object }>>();
	root.traverse((object) => {
		if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
			things.add(object.geometry);
			const materials: THREE.Material[] = Array.isArray(object.material)
				? object.material
				: [object.material];
			for (const material of materials) {
				things.add(material);
				for (const value of Object.values(material))
					if (value instanceof THREE.Texture) things.add(value);
			}
		}
	});
	return things;
}

describe('createDress', () => {
	beforeAll(() => {
		vi.stubGlobal('document', fakeDocument);
	});
	afterAll(() => {
		vi.unstubAllGlobals();
	});

	it('builds each piece shown into the plaza, merged into a few meshes', async () => {
		const { root, dress } = dressed();
		dress.show([of('tree'), of('gifts'), of('lights')]);
		await dress.settled();
		const pieces = root.children.slice(3);
		expect(pieces).toHaveLength(3);
		for (const piece of pieces) {
			let meshes = 0;
			piece.traverse((object) => {
				if (object instanceof THREE.Mesh) meshes++;
			});
			expect(meshes).toBeLessThan(8);
		}
	});

	it('lets go of what only its pieces held once they no longer show, and of nothing the plaza shares', async () => {
		const { root, dress } = dressed();
		const before = held(root);
		dress.show(PIECES);
		await dress.settled();
		const theirs = [...held(root)].filter((thing) => !before.has(thing));
		expect(theirs.length).toBeGreaterThan(0);
		const freed = new Set<unknown>();
		for (const thing of [...theirs, ...before])
			thing.addEventListener('dispose', () => freed.add(thing));
		dress.show([]);
		expect(root.children).toHaveLength(3);
		for (const thing of theirs) expect(freed.has(thing), String(thing)).toBe(true);
		for (const thing of before) expect(freed.has(thing), String(thing)).toBe(false);
	});

	it('keeps to the pieces the lowest tier keeps, and builds no other there', async () => {
		const { root, dress } = dressed();
		dress.setTier('low');
		dress.show([of('tree'), of('lights')]);
		await dress.settled();
		expect(root.children).toHaveLength(4);
		dress.setTier('high');
		await dress.settled();
		expect(root.children).toHaveLength(5);
		dress.setTier('low');
		await dress.settled();
		const shown = root.children.slice(3).map((piece) => piece.visible);
		expect(shown).toEqual([true, false]);
	});

	it("shows the pieces' ink lines as the tier shows its outlines", async () => {
		const { root, dress } = dressed();
		dress.show([of('tree')]);
		await dress.settled();
		const hulls: THREE.Object3D[] = [];
		root.children[3]?.traverse((object) => {
			if (isHull(object)) hulls.push(object);
		});
		expect(hulls.length).toBeGreaterThan(0);
		expect(hulls.every((hull) => hull.visible)).toBe(true);
		dress.setTier('low');
		expect(hulls.every((hull) => !hull.visible)).toBe(true);
	});

	it("tints the sky for the night, and gives it back its dusk when it's over", async () => {
		const { dress, tints } = dressed();
		const sky = of('sky');
		dress.show([sky]);
		await dress.settled();
		expect(tints.at(-1)).toEqual(sky.piece.kind === 'sky' ? sky.piece.tint : null);
		dress.show([]);
		expect(tints.at(-1)).toBeNull();
	});

	it('lets go at once of a piece that stops showing while it is built', async () => {
		const { root, dress } = dressed();
		dress.show([of('tree')]);
		dress.show([]);
		await dress.settled();
		expect(root.children).toHaveLength(3);
	});

	it('builds nothing once it is disposed of, and lets every piece go', async () => {
		const { root, dress } = dressed();
		dress.show([of('gifts')]);
		await dress.settled();
		dress.dispose();
		dress.show([of('tree')]);
		await dress.settled();
		expect(root.children).toHaveLength(3);
	});

	it('moves the fireworks on each frame, unless asked for less motion', async () => {
		for (const reducedMotion of [false, true]) {
			const { root, dress } = dressed(reducedMotion);
			dress.show([of('fireworks')]);
			await dress.settled();
			const points = root.children[3]?.children.find((child) => child instanceof THREE.Points);
			const colors = points instanceof THREE.Points ? points.geometry.getAttribute('color') : null;
			const version = colors instanceof THREE.BufferAttribute ? colors.version : 0;
			dress.step(0.016, 3);
			const after = colors instanceof THREE.BufferAttribute ? colors.version : 0;
			expect(after > version).toBe(!reducedMotion);
		}
	});
});
