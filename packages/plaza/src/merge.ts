// The static merge: everything in the plaza that never moves, baked into world space and merged
// into a few draw calls.
// - Every plain lit color and every packable drawing becomes one toon with vertex colors and the
//   props' atlas; every plain unlit color becomes one unlit material with vertex colors.
// - Any other material is merged with the meshes that share it, and a box with a drawn face is
//   split by its faces' materials.
// - Every outlined static mesh becomes part of one hull, with a thickness per vertex.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { isDynamic, isHull, isPlain, isPlainBasic, outlineOf, markHull } from './kit/marks';
import type { Materials } from './kit/materials';
import { OUTLINE, type Outline } from './outline';
import { packAtlas, packable, type PropAtlas } from './propAtlas';
import type { Retess } from './retess';

interface Bucket {
	readonly material: THREE.Material;
	readonly cast: boolean;
	readonly receive: boolean;
	readonly geometries: THREE.BufferGeometry[];
}

interface Range {
	readonly start: number;
	readonly count: number;
}

export interface MergeKit {
	readonly materials: Materials;
	readonly outline: Outline;
	readonly retess: Retess;
}

/** A copy of `source` with only the attributes in `keep`, indexed, in world space. */
function prepare(
	source: THREE.BufferGeometry,
	matrix: THREE.Matrix4,
	keep: readonly string[],
	range?: Range,
): THREE.BufferGeometry {
	const g = new THREE.BufferGeometry();
	for (const name of keep) {
		if (source.hasAttribute(name)) g.setAttribute(name, source.getAttribute(name).clone());
	}
	const vertices = source.getAttribute('position').count;
	const start = range?.start ?? 0;
	const count = range?.count ?? source.index?.count ?? vertices;
	const index = new Uint32Array(count);
	for (let i = 0; i < count; i++)
		index[i] = source.index ? source.index.getX(start + i) : start + i;
	// A mirrored transform flips the winding: swap two corners of every triangle back.
	if (matrix.determinant() < 0) {
		for (let i = 0; i + 2 < count; i += 3) {
			const second = index[i + 1] ?? 0;
			index[i + 1] = index[i + 2] ?? 0;
			index[i + 2] = second;
		}
	}
	g.setIndex(new THREE.BufferAttribute(index, 1));
	g.applyMatrix4(matrix);
	return g;
}

/** `n` copies of `value`, as an attribute's array. */
function fill(n: number, value: readonly number[]): Float32Array {
	const out = new Float32Array(n * value.length);
	for (let i = 0; i < n; i++) out.set(value, i * value.length);
	return out;
}

function colorOf(material: THREE.Material): THREE.Color {
	return 'color' in material && material.color instanceof THREE.Color
		? material.color
		: new THREE.Color('#ffffff');
}

const hasMap = (material: THREE.Material): boolean =>
	'map' in material && material.map instanceof THREE.Texture;

const usesVertexColors = (material: THREE.Material): boolean => material.vertexColors;

const isStatic = (object: THREE.Object3D): object is THREE.Mesh =>
	object instanceof THREE.Mesh &&
	!(object instanceof THREE.InstancedMesh) &&
	!isDynamic(object) &&
	!isHull(object);

const materialsOf = (mesh: THREE.Mesh): THREE.Material[] =>
	Array.isArray(mesh.material) ? mesh.material : [mesh.material];

/**
 * Merges every static mesh under `root` in place, awaiting `pause` before each mesh and each merged
 * draw call, where the page may take a turn.
 */
export async function mergeStatic(
	root: THREE.Object3D,
	{ materials, outline, retess }: MergeKit,
	pause: () => Promise<void>,
): Promise<void> {
	root.updateMatrixWorld(true);
	const drawings = new Set<THREE.Texture>();
	root.traverse((object) => {
		if (!isStatic(object)) return;
		for (const material of materialsOf(object)) {
			const map = packable(material);
			if (map) drawings.add(map);
		}
	});
	const atlas: PropAtlas = packAtlas([...drawings]);
	const atlasToon = materials.toonWith('#ffffff', { vertexColors: true, map: atlas.texture });
	const vertexBasic = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

	const buckets = new Map<string, Bucket>();
	const bucket = (key: string, make: () => Omit<Bucket, 'geometries'>): Bucket => {
		let b = buckets.get(key);
		if (!b) {
			b = { ...make(), geometries: [] };
			buckets.set(key, b);
		}
		return b;
	};

	/** A plain color or a packed drawing, into the atlas toon or the unlit material. */
	const addFlat = (mesh: THREE.Mesh, material: THREE.Material, range?: Range): boolean => {
		const map = packable(material);
		const toAtlas = isPlain(material) || map !== null;
		if (!toAtlas && !isPlainBasic(material)) return false;
		const flags = `${mesh.castShadow ? '|c' : ''}${mesh.receiveShadow ? '|r' : ''}`;
		// The unlit flat props cast no shadow: they're glints and lights, too small or bright for one.
		const b = toAtlas
			? bucket(`atlas${flags}`, () => ({
					material: atlasToon,
					cast: mesh.castShadow,
					receive: mesh.receiveShadow,
				}))
			: bucket('basic', () => ({ material: vertexBasic, cast: false, receive: false }));
		const g = prepare(
			mesh.geometry,
			mesh.matrixWorld,
			map ? ['position', 'normal', 'uv'] : ['position', 'normal'],
			range,
		);
		const n = g.getAttribute('position').count;
		const { r, g: green, b: blue } = colorOf(material);
		g.setAttribute('color', new THREE.BufferAttribute(fill(n, [r, green, blue]), 3));
		if (map) {
			const rect = atlas.rects.get(map);
			if (!rect) throw new Error('A packed drawing is missing from the atlas');
			const uv = g.getAttribute('uv');
			for (let i = 0; i < uv.count; i++) {
				uv.setXY(
					i,
					(rect.x + uv.getX(i) * rect.w) / atlas.width,
					1 - (rect.y + (1 - uv.getY(i)) * rect.h) / atlas.height,
				);
			}
		} else if (toAtlas) {
			g.setAttribute('uv', new THREE.BufferAttribute(fill(n, atlas.white), 2));
		}
		b.geometries.push(g);
		return true;
	};

	/** Any other material, merged with the meshes that share it. */
	const addPiece = (mesh: THREE.Mesh, material: THREE.Material, range?: Range): void => {
		if (addFlat(mesh, material, range)) return;
		// An opaque drawn toon shares the atlas toon's program once it takes vertex colors (white).
		if (material instanceof THREE.MeshToonMaterial && material.map && !material.transparent) {
			material.vertexColors = true;
		}
		const flags = `${mesh.castShadow ? '|c' : ''}${mesh.receiveShadow ? '|r' : ''}`;
		const b = bucket(`${material.uuid}${flags}`, () => ({
			material,
			cast: mesh.castShadow,
			receive: mesh.receiveShadow,
		}));
		const keep = ['position', 'normal'];
		if (hasMap(material)) keep.push('uv');
		if (usesVertexColors(material) && mesh.geometry.hasAttribute('color')) keep.push('color');
		const g = prepare(mesh.geometry, mesh.matrixWorld, keep, range);
		// A vertex-colored material on a geometry without colors, such as the water: white ones.
		if (usesVertexColors(material) && !g.hasAttribute('color')) {
			const n = g.getAttribute('position').count;
			g.setAttribute('color', new THREE.BufferAttribute(fill(n, [1, 1, 1]), 3));
		}
		b.geometries.push(g);
	};

	const hulls: THREE.BufferGeometry[] = [];
	const merged: THREE.Mesh[] = [];
	const statics: THREE.Mesh[] = [];
	root.traverse((object) => {
		if (isStatic(object)) statics.push(object);
	});
	for (const object of statics) {
		await pause();
		retess.mesh(object);
		const mats = materialsOf(object);
		if (mats.some((material) => material instanceof THREE.ShaderMaterial)) continue;
		if (Array.isArray(object.material)) {
			for (const { start, count, materialIndex } of object.geometry.groups) {
				const material = mats[materialIndex ?? 0];
				if (material) addPiece(object, material, { start, count });
			}
		} else {
			addPiece(object, object.material);
		}
		const first = mats[0];
		const thickness = (first && outlineOf(first)) ?? OUTLINE;
		if (thickness > 0) {
			const h = prepare(object.geometry, object.matrixWorld, ['position', 'normal']);
			const n = h.getAttribute('position').count;
			h.setAttribute('aThick', new THREE.BufferAttribute(new Float32Array(n).fill(thickness), 1));
			hulls.push(h);
		}
		merged.push(object);
	}
	for (const mesh of merged) mesh.removeFromParent();

	const combine = (geometries: THREE.BufferGeometry[]): THREE.BufferGeometry => {
		const out = mergeGeometries(geometries, false);
		for (const g of geometries) g.dispose();
		if (!out) throw new Error('The plaza could not merge its static meshes');
		return out;
	};
	for (const b of buckets.values()) {
		await pause();
		const mesh = new THREE.Mesh(combine(b.geometries), b.material);
		mesh.castShadow = b.cast;
		mesh.receiveShadow = b.receive;
		mesh.matrixAutoUpdate = false;
		root.add(mesh);
	}
	if (hulls.length > 0) {
		await pause();
		const hull = markHull(new THREE.Mesh(combine(hulls), outline.perVertexMaterial()));
		hull.matrixAutoUpdate = false;
		root.add(hull);
	}
}
