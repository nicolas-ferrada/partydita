// Frees what a scene holds on the GPU: every geometry, material, texture and shadow map in it, or
// only what a part of it holds that the rest doesn't share.
import * as THREE from 'three';

/** What objects hold on the GPU, each thing once. */
interface Held {
	readonly geometries: Set<THREE.BufferGeometry>;
	readonly materials: Set<THREE.Material>;
	readonly textures: Set<THREE.Texture>;
	readonly shadows: Set<THREE.LightShadow>;
	readonly instanced: Set<THREE.InstancedMesh>;
}

/** The textures a material holds: its maps, and any texture among a shader's uniforms. */
function texturesOf(material: THREE.Material): THREE.Texture[] {
	const values: unknown[] = Object.values(material);
	if (material instanceof THREE.ShaderMaterial) {
		values.push(...Object.values(material.uniforms).map((uniform) => uniform.value));
	}
	return values.filter((value): value is THREE.Texture => value instanceof THREE.Texture);
}

/** What everything under `root` holds, leaving out what's under `skip` when it's given. */
function heldBy(root: THREE.Object3D, skip?: THREE.Object3D): Held {
	const held: Held = {
		geometries: new Set(),
		materials: new Set(),
		textures: new Set(),
		shadows: new Set(),
		instanced: new Set(),
	};
	const visit = (object: THREE.Object3D): void => {
		if (object === skip) return;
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
		for (const child of object.children) visit(child);
	};
	visit(root);
	for (const material of held.materials)
		for (const texture of texturesOf(material)) held.textures.add(texture);
	return held;
}

/** Disposes of what `held` holds, but none of what `kept` does. */
function free(held: Held, kept?: Held): void {
	const unless = <T>(things: Set<T>, keep?: Set<T>): T[] =>
		[...things].filter((thing) => !keep?.has(thing));
	for (const mesh of unless(held.instanced, kept?.instanced)) mesh.dispose();
	for (const geometry of unless(held.geometries, kept?.geometries)) geometry.dispose();
	for (const material of unless(held.materials, kept?.materials)) material.dispose();
	for (const texture of unless(held.textures, kept?.textures)) texture.dispose();
	for (const shadow of unless(held.shadows, kept?.shadows)) shadow.dispose();
}

/** Disposes of everything under `root` that holds GPU memory, each thing once. */
export function disposeScene(root: THREE.Object3D): void {
	free(heldBy(root));
}

/**
 * Disposes of what `part`, within `scene`, holds on the GPU that nothing else in `scene` holds too,
 * such as a material or a texture the plaza's props share, which stay as they are.
 */
export function disposePart(part: THREE.Object3D, scene: THREE.Object3D): void {
	free(heldBy(part), heldBy(scene, part));
}
