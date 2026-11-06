// A toon whose colors come per instance: each vertex takes one of its instance's three colors
// (iCol0, iCol1, iCol2), picked by its aSlot, or keeps its own color when aSlot is -1.
import * as THREE from 'three';

/**
 * The instanced toon. Every mesh drawn with one shares a single program, whatever its colors: the
 * key below tells three.js that the edited shader doesn't change between them.
 */
export function instancedToon(
	gradientMap: THREE.Texture,
	side: THREE.Side = THREE.FrontSide,
): THREE.MeshToonMaterial {
	const material = new THREE.MeshToonMaterial({
		color: '#ffffff',
		gradientMap,
		vertexColors: true,
		side,
	});
	material.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <color_pars_vertex>',
				'#include <color_pars_vertex>\nattribute float aSlot;\nattribute vec3 iCol0;\nattribute vec3 iCol1;\nattribute vec3 iCol2;',
			)
			.replace(
				'#include <color_vertex>',
				'vColor = vec4(color, 1.0);\nif (aSlot > 1.5) vColor.rgb = iCol2; else if (aSlot > 0.5) vColor.rgb = iCol1; else if (aSlot > -0.5) vColor.rgb = iCol0;',
			);
	};
	material.customProgramCacheKey = () => 'instanced-toon';
	return material;
}
