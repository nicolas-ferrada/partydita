// Variants within one instanced mesh: a vertex marked with a variant (aVariant) shows only on the
// instances that pick it (iVariant), and one marked -1 shows on all. One draw then holds every
// mouth, or eyes with and without lids, and a mood changes with a number rather than a mesh.
import type * as THREE from 'three';

/** The attributes the variant check reads. */
export const VARIANT_ATTRIBUTES = 'attribute float aVariant;\nattribute float iVariant;';

/**
 * Puts a vertex of a variant its instance didn't pick beyond the far plane, where all three
 * corners of its triangles are clipped away. It goes after the shader has placed the vertex.
 */
export const HIDE_OTHER_VARIANTS =
	'if (aVariant > -0.5 && abs(aVariant - iVariant) > 0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);';

/** Adds the variant check to the vertex shader of one of three.js's built-in materials. */
export function addVariants(shader: THREE.WebGLProgramParametersWithUniforms): void {
	shader.vertexShader = shader.vertexShader
		.replace('#include <common>', `#include <common>\n${VARIANT_ATTRIBUTES}`)
		.replace('#include <fog_vertex>', `#include <fog_vertex>\n${HIDE_OTHER_VARIANTS}`);
}
