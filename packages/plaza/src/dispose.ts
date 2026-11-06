// Frees what a scene holds on the GPU: every geometry, material, texture and shadow map in it.
import * as THREE from 'three';

/** The textures a material holds: its maps, and any texture among a shader's uniforms. */
function texturesOf(material: THREE.Material): THREE.Texture[] {
	const values: unknown[] = Object.values(material);
	if (material instanceof THREE.ShaderMaterial) {
		values.push(...Object.values(material.uniforms).map((uniform) => uniform.value));
	}
	return values.filter((value): value is THREE.Texture => value instanceof THREE.Texture);
}

/** Disposes of everything under `root` that holds GPU memory, each thing once. */
export function disposeScene(root: THREE.Object3D): void {
	const geometries = new Set<THREE.BufferGeometry>();
	const materials = new Set<THREE.Material>();
	const textures = new Set<THREE.Texture>();
	const shadows = new Set<THREE.LightShadow>();
	root.traverse((object) => {
		if (
			object instanceof THREE.Mesh ||
			object instanceof THREE.Points ||
			object instanceof THREE.Line
		) {
			geometries.add(object.geometry);
			const list: THREE.Material[] = Array.isArray(object.material)
				? object.material
				: [object.material];
			for (const material of list) materials.add(material);
		}
		if (object instanceof THREE.InstancedMesh) object.dispose();
		if ('shadow' in object && object.shadow instanceof THREE.LightShadow)
			shadows.add(object.shadow);
	});
	for (const material of materials)
		for (const texture of texturesOf(material)) textures.add(texture);
	for (const geometry of geometries) geometry.dispose();
	for (const material of materials) material.dispose();
	for (const texture of textures) texture.dispose();
	for (const shadow of shadows) shadow.dispose();
}
