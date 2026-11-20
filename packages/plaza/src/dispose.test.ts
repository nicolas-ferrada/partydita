import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { disposeApart, disposeScene } from './dispose';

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

describe('disposeApart', () => {
	it('frees what only the part holds, and leaves what the rest draws with too', () => {
		const shared = new THREE.MeshToonMaterial();
		const gradient = new THREE.DataTexture(new Uint8Array([1, 2, 3]), 3, 1, THREE.RedFormat);
		const atlas = new THREE.Texture();
		const own = new THREE.MeshToonMaterial({ map: atlas, gradientMap: gradient });
		const kept = new THREE.MeshToonMaterial({ gradientMap: gradient });
		const geometry = new THREE.BoxGeometry();
		const sharedGeometry = new THREE.BoxGeometry();
		const rest = new THREE.Scene();
		rest.add(new THREE.Mesh(sharedGeometry, [shared, kept]));
		const part = new THREE.Group();
		part.add(new THREE.Mesh(geometry, own), new THREE.Mesh(sharedGeometry, shared));
		const instanced = new THREE.InstancedMesh(new THREE.BoxGeometry(), shared, 2);
		part.add(instanced);
		const counts = watch(shared, gradient, atlas, own, kept, geometry, sharedGeometry, instanced);
		disposeApart(part, rest);
		expect(counts.get(own)).toBe(1);
		expect(counts.get(atlas)).toBe(1);
		expect(counts.get(geometry)).toBe(1);
		expect(counts.get(instanced)).toBe(1);
		expect(counts.get(shared)).toBe(0);
		expect(counts.get(gradient)).toBe(0);
		expect(counts.get(kept)).toBe(0);
		expect(counts.get(sharedGeometry)).toBe(0);
	});
});
