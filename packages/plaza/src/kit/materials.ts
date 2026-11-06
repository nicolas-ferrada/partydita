// The materials of one plaza: its cel-shaded toons, sharing one gradient and one material per
// plain color, and its flat unlit colors.
import * as THREE from 'three';
import { markPlain, markPlainBasic } from './marks';

export interface Materials {
	/** The three light bands every toon is shaded with. */
	readonly gradientMap: THREE.DataTexture;
	/** The plain toon of a color, shared by every mesh of that color. */
	toon(color: string): THREE.MeshToonMaterial;
	/** A toon of its own, such as one with a drawing: the merge keeps it apart or packs its drawing. */
	toonWith(color: string, parameters: THREE.MeshToonMaterialParameters): THREE.MeshToonMaterial;
	/** A plain toon of its own, for a mesh that needs its own ink line or color. */
	plainToon(color: string): THREE.MeshToonMaterial;
	/** An unlit color: a flat one unless it has a map, is see-through or sets its sides. */
	basic(color: string, parameters?: THREE.MeshBasicMaterialParameters): THREE.MeshBasicMaterial;
}

export function createMaterials(): Materials {
	const gradientMap = new THREE.DataTexture(new Uint8Array([150, 212, 255]), 3, 1, THREE.RedFormat);
	gradientMap.minFilter = THREE.NearestFilter;
	gradientMap.magFilter = THREE.NearestFilter;
	gradientMap.needsUpdate = true;

	const plainToon = (color: string): THREE.MeshToonMaterial =>
		markPlain(new THREE.MeshToonMaterial({ color, gradientMap }));
	const toons = new Map<string, THREE.MeshToonMaterial>();

	return {
		gradientMap,
		toon(color) {
			let material = toons.get(color);
			if (!material) {
				material = plainToon(color);
				toons.set(color, material);
			}
			return material;
		},
		toonWith: (color, parameters) =>
			new THREE.MeshToonMaterial({ color, gradientMap, ...parameters }),
		plainToon,
		basic(color, parameters = {}) {
			const material = new THREE.MeshBasicMaterial({ color, toneMapped: false, ...parameters });
			const flat = !parameters.map && !parameters.transparent && parameters.side === undefined;
			return flat ? markPlainBasic(material) : material;
		},
	};
}
