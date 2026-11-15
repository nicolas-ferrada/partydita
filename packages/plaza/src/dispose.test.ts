import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { disposePart, disposeScene } from './dispose';

/** Counts the dispose events of each thing. */
function watch(...things: THREE.EventDispatcher<{ dispose: object }>[]): Map<unknown, number> {
	const counts = new Map<unknown, number>();
	for (const thing of things) {
		counts.set(thing, 0);
		thing.addEventListener('dispose', () => counts.set(thing, (counts.get(thing) ?? 0) + 1));
	}
	return counts;
}

describe('disposeScene', () => {
	it('frees every geometry, material and texture under the root, each once', () => {
		const shared = new THREE.BoxGeometry();
		const map = new THREE.Texture();
		const gradient = new THREE.DataTexture(new Uint8Array([1, 2, 3]), 3, 1, THREE.RedFormat);
		const toon = new THREE.MeshToonMaterial({ map, gradientMap: gradient });
		const plain = new THREE.MeshBasicMaterial();
		const uniform = new THREE.Texture();
		const shader = new THREE.ShaderMaterial({ uniforms: { image: { value: uniform } } });
		const points = new THREE.BufferGeometry();
		const scene = new THREE.Scene();
		const group = new THREE.Group();
		scene.add(group);
		group.add(new THREE.Mesh(shared, toon), new THREE.Mesh(shared, [plain, toon]));
		scene.add(new THREE.Mesh(new THREE.PlaneGeometry(), shader));
		scene.add(new THREE.Points(points, new THREE.PointsMaterial({ map })));
		const counts = watch(shared, map, gradient, toon, plain, uniform, shader, points);
		disposeScene(scene);
		for (const [thing, count] of counts) expect(count, String(thing)).toBe(1);
	});

	it("frees a light's shadow map", () => {
		const sun = new THREE.DirectionalLight();
		sun.castShadow = true;
		const target = new THREE.WebGLRenderTarget(4, 4);
		sun.shadow.map = target;
		const counts = watch(target);
		const scene = new THREE.Scene();
		scene.add(sun);
		disposeScene(scene);
		expect(counts.get(target)).toBe(1);
	});

	it("frees an instanced mesh's instances", () => {
		const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3);
		const counts = watch(mesh);
		const scene = new THREE.Scene();
		scene.add(mesh);
		disposeScene(scene);
		expect(counts.get(mesh)).toBe(1);
	});
});

describe('disposePart', () => {
	it('frees what only the part holds, and leaves what the rest of the scene shares with it', () => {
		const sharedGeometry = new THREE.BoxGeometry();
		const sharedMap = new THREE.Texture();
		const sharedMaterial = new THREE.MeshBasicMaterial({ map: sharedMap });
		const ownGeometry = new THREE.SphereGeometry();
		const ownMap = new THREE.Texture();
		const ownMaterial = new THREE.PointsMaterial({ map: sharedMap, alphaMap: ownMap });
		const scene = new THREE.Scene();
		scene.add(new THREE.Mesh(sharedGeometry, sharedMaterial));
		const part = new THREE.Group();
		scene.add(part);
		const nested = new THREE.Group();
		part.add(nested);
		nested.add(new THREE.Mesh(sharedGeometry, sharedMaterial));
		nested.add(new THREE.Points(ownGeometry, ownMaterial));
		const counts = watch(
			sharedGeometry,
			sharedMap,
			sharedMaterial,
			ownGeometry,
			ownMap,
			ownMaterial,
		);
		disposePart(part, scene);
		expect(counts.get(ownGeometry)).toBe(1);
		expect(counts.get(ownMaterial)).toBe(1);
		expect(counts.get(ownMap)).toBe(1);
		expect(counts.get(sharedGeometry)).toBe(0);
		expect(counts.get(sharedMaterial)).toBe(0);
		expect(counts.get(sharedMap)).toBe(0);
	});
});
