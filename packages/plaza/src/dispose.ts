// Frees what a scene holds on the GPU: every geometry, material, texture and shadow map in it; or
// what a part taken out of it holds that the rest of it doesn't share.
import * as THREE from 'three';

/** The textures a material holds: its maps, and any texture among a shader's uniforms. */
function texturesOf(material: THREE.Material): THREE.Texture[] {
	const values: unknown[] = Object.values(material);
	if (material instanceof THREE.ShaderMaterial) {
		values.push(...Object.values(material.uniforms).map((uniform) => uniform.value));
	}
	return values.filter((value): value is THREE.Texture => value instanceof THREE.Texture);
}

/** What holds GPU memory under `root`, each thing once. */
interface Held {
	readonly geometries: Set<THREE.BufferGeometry>;
	readonly materials: Set<THREE.Material>;
	readonly textures: Set<THREE.Texture>;
	readonly shadows: Set<THREE.LightShadow>;
	readonly instanced: Set<THREE.InstancedMesh>;
}

function heldUnder(root: THREE.Object3D): Held {
	const held: Held = {
		geometries: new Set(),
		materials: new Set(),
		textures: new Set(),
		shadows: new Set(),
		instanced: new Set(),
	};
	root.traverse((object) => {
		if (
			object instanceof THREE.Mesh ||
			object instanceof THREE.Points ||
			object instanceof THREE.Line
		) {
			held.geometries.add(object.geometry);
			const list: THREE.Material[] = Array.isArray(object.material)
				? object.material
				: [object.material];
			for (const material of list) held.materials.add(material);
		}
		if (object instanceof THREE.InstancedMesh) held.instanced.add(object);
		if ('shadow' in object && object.shadow instanceof THREE.LightShadow)
			held.shadows.add(object.shadow);
	});
	for (const material of held.materials)
		for (const texture of texturesOf(material)) held.textures.add(texture);
	return held;
}

/** Disposes of what `held` lists, but what `kept` holds too. */
function free(held: Held, kept?: Held): void {
	const own = <T>(thing: T, shared: Set<T> | undefined): boolean => !shared?.has(thing);
	for (const mesh of held.instanced) mesh.dispose();
	for (const geometry of held.geometries) if (own(geometry, kept?.geometries)) geometry.dispose();
	for (const material of held.materials) if (own(material, kept?.materials)) material.dispose();
	for (const texture of held.textures) if (own(texture, kept?.textures)) texture.dispose();
	for (const shadow of held.shadows) if (own(shadow, kept?.shadows)) shadow.dispose();
}

/** Disposes of everything under `root` that holds GPU memory, each thing once. */
export function disposeScene(root: THREE.Object3D): void {
	free(heldUnder(root));
}

/**
 * Disposes of what `part` holds that nothing under `rest` holds too: a part taken out of a scene,
 * whose materials or textures, such as the plaza's shared ones, the rest may still draw with.
 */
export function disposeApart(part: THREE.Object3D, rest: THREE.Object3D): void {
	free(heldUnder(part), heldUnder(rest));
}
