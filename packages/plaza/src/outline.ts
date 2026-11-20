// The ink outline of one plaza, as inverted hulls: back faces pushed out along their normals and
// drawn in ink, one extra draw per outlined mesh rather than a second pass over the whole scene.
// The vertex math is three.js's OutlineEffect's, so the line weight matches it, and it works for
// instanced meshes, with variants or without, and for merged geometry that carries a thickness per
// vertex.
import * as THREE from 'three';
import { markHull } from './kit/marks';
import { INK } from './kit/palette';
import { HIDE_OTHER_VARIANTS, VARIANT_ATTRIBUTES } from './kit/variants';

/** The default ink line's thickness, in OutlineEffect's units: clip space, scaled by w. */
export const OUTLINE = 0.0036;

const vertexShader = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
uniform float thickness;
uniform float thickScale;
#ifdef PER_VERTEX
attribute float aThick;
#endif
#ifdef VARIANTS
${VARIANT_ATTRIBUTES}
#endif
void main() {
  vec4 p = vec4(position, 1.0);
  vec4 q = vec4(position - normal, 1.0);
  #ifdef USE_INSTANCING
    p = instanceMatrix * p;
    q = instanceMatrix * q;
  #endif
  vec4 mvPosition = modelViewMatrix * p;
  vec4 pos = projectionMatrix * mvPosition;
  vec4 pos2 = projectionMatrix * (modelViewMatrix * q);
  vec4 norm = normalize(pos - pos2);
  #ifdef PER_VERTEX
    float t = aThick;
  #else
    float t = thickness;
  #endif
  gl_Position = pos + norm * t * thickScale * pos.w;
  #include <fog_vertex>
  #ifdef VARIANTS
  ${HIDE_OTHER_VARIANTS}
  #endif
}`;

const fragmentShader = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform vec3 outlineColor;
void main() {
  gl_FragColor = vec4(outlineColor, 1.0);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export interface Outline {
	/** Scales every ink line of the plaza, so they keep their weight on screen whatever its size. */
	readonly scale: { value: number };
	/** The default ink line's thickness (OUTLINE), for a piece that carries it per vertex. */
	readonly thickness: number;
	/** The hull material for merged geometry, which carries each vertex's thickness (aThick). */
	perVertexMaterial(): THREE.ShaderMaterial;
	/**
	 * A hull for an instanced mesh, sharing its geometry and its instances' matrices. With
	 * `variants`, it outlines only the variant each instance picks (see kit/variants.ts).
	 */
	hullForInstanced(
		mesh: THREE.InstancedMesh,
		thickness?: number,
		variants?: boolean,
	): THREE.InstancedMesh;
}

export function createOutline(): Outline {
	const scale = { value: 1 };
	const materials = new Map<string, THREE.ShaderMaterial>();
	/** The hull material of one kind, shared by every hull of that kind. */
	const material = (
		key: string,
		thickness: number,
		defines: Record<string, string>,
	): THREE.ShaderMaterial => {
		let m = materials.get(key);
		if (!m) {
			m = new THREE.ShaderMaterial({
				uniforms: THREE.UniformsUtils.merge([
					THREE.UniformsLib.fog,
					{ thickness: { value: thickness }, outlineColor: { value: new THREE.Color(INK) } },
				]),
				vertexShader,
				fragmentShader,
				side: THREE.BackSide,
				fog: true,
				defines,
			});
			// The same object in every hull material, so one write rescales them all.
			m.uniforms.thickScale = scale;
			materials.set(key, m);
		}
		return m;
	};
	return {
		scale,
		thickness: OUTLINE,
		perVertexMaterial: () => material('per-vertex', OUTLINE, { PER_VERTEX: '' }),
		hullForInstanced(mesh, thickness = OUTLINE, variants = false) {
			const kind = variants
				? material(`${thickness}|variants`, thickness, { VARIANTS: '' })
				: material(String(thickness), thickness, {});
			const hull = new THREE.InstancedMesh(mesh.geometry, kind, mesh.count);
			hull.instanceMatrix = mesh.instanceMatrix;
			hull.castShadow = hull.receiveShadow = false;
			hull.frustumCulled = false;
			return markHull(hull);
		},
	};
}
