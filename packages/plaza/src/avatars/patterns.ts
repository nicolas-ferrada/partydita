// The patterns a body shows, drawn by the body's own shader rather than as parts of their own, so a
// pattern adds no geometry and no draw: which one each avatar shows, in which color, and the shader
// that draws it. The body's instances carry the pattern (iPattern) and its color (their second
// color, iCol1), and the shader colors each point of the body by where it lies on it, in the body's
// own units, as the flat drawing clips its pattern to the body's outline.
import type * as THREE from 'three';
import { tint } from '../kit/color';
import type { Design, Pattern } from './design';

/** Each pattern's number on the body's instances: none is 0. */
export const PATTERN_IDS: Readonly<Record<Pattern, number>> = { belly: 1, stripes: 2, dots: 3 };

/** How much lighter than the body its belly is, as the board's white over it. */
const BELLY_TINT = 0.45;

/** The pattern `design`'s body shows, by its number. */
export const patternOf = (design: Design): number =>
	design.pattern ? PATTERN_IDS[design.pattern] : 0;

/** The color it's drawn in: the belly a lighter shade of the body, the others the accent. */
export const patternColor = (design: Design): string =>
	design.pattern === 'belly' ? tint(design.color, BELLY_TINT) : design.accent;

/**
 * Where each pattern lies, in the body's units, from its bottom (0.03) to its crown (0.71): all of
 * them under the cheeks and the mouth, as the board draws them.
 */
const BELLY = { y: 0.167, across: 0.2, up: 0.108 } as const;
/** Three bands round the body, each half as tall as the step from one to the next. */
const STRIPES = { bottom: 0.033, every: 0.083, count: 3 } as const;
/** Rows of dots round the body, every other row turned half a step. */
const DOTS = { top: 0.2, every: 0.071, rows: 3, round: 8, radius: 0.028 } as const;

/** A number as GLSL reads a float. */
const f = (n: number): string => n.toFixed(4);

const VERTEX_DECLARATIONS = /* glsl */ `
attribute float iPattern;
varying vec3 vSkin;
varying float vPattern;
varying vec3 vPatternColor;`;

const VERTEX = /* glsl */ `
vSkin = position;
vPattern = iPattern;
vPatternColor = iCol1;
#ifdef USE_INSTANCING_COLOR
vPatternColor *= instanceColor.rgb;
#endif`;

/**
 * How much of the pattern covers point `p`, from 0 to 1. Each pattern gives the distance to its
 * edge, below 0 inside it, and its edge is softened over about a pixel, so that a far avatar's
 * stripes and dots don't shimmer as it moves.
 */
const FRAGMENT_DECLARATIONS = /* glsl */ `
varying vec3 vSkin;
varying float vPattern;
varying vec3 vPatternColor;
float patternCover(vec3 p, float pattern) {
	float pixel = 0.5 * length(fwidth(p));
	float d = 1.0;
	if (abs(pattern - ${f(PATTERN_IDS.dots)}) < 0.5) {
		float row = clamp(floor((${f(DOTS.top)} - p.y) / ${f(DOTS.every)} + 0.5), 0.0, ${f(DOTS.rows - 1)});
		float dy = p.y - (${f(DOTS.top)} - row * ${f(DOTS.every)});
		float turn = 6.2831853 / ${f(DOTS.round)};
		float shift = mod(row, 2.0) * 0.5;
		float a = atan(p.x, p.z + 0.00001);
		float k = floor(a / turn - shift + 0.5) + shift;
		d = length(vec2((a - k * turn) * length(p.xz), dy)) - ${f(DOTS.radius)};
	} else if (abs(pattern - ${f(PATTERN_IDS.stripes)}) < 0.5) {
		float t = (p.y - ${f(STRIPES.bottom)}) / ${f(STRIPES.every)};
		float k = clamp(floor(t + 0.25), 0.0, ${f(STRIPES.count - 1)});
		d = (abs(t - k - 0.25) - 0.25) * ${f(STRIPES.every)};
	} else if (abs(pattern - ${f(PATTERN_IDS.belly)}) < 0.5) {
		vec2 e = vec2(p.x / ${f(BELLY.across)}, (p.y - ${f(BELLY.y)}) / ${f(BELLY.up)});
		d = p.z > 0.0 ? (length(e) - 1.0) * ${f(BELLY.up)} : 1.0;
	}
	return 1.0 - smoothstep(-pixel, pixel, d);
}`;

const FRAGMENT = /* glsl */ `
diffuseColor.rgb = mix(diffuseColor.rgb, vPatternColor, patternCover(vSkin, vPattern));`;

/**
 * `material`, an instanced toon (kit/instancedToon.ts), drawing each instance's pattern on it too:
 * a program of its own, which only the body draws with.
 */
export function patterned(material: THREE.MeshToonMaterial): THREE.MeshToonMaterial {
	const toon = material.onBeforeCompile.bind(material);
	const key = material.customProgramCacheKey();
	material.onBeforeCompile = (shader, renderer) => {
		toon(shader, renderer);
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', `#include <common>${VERTEX_DECLARATIONS}`)
			.replace('#include <begin_vertex>', `#include <begin_vertex>${VERTEX}`);
		shader.fragmentShader = shader.fragmentShader
			.replace('#include <common>', `#include <common>${FRAGMENT_DECLARATIONS}`)
			.replace('#include <color_fragment>', `#include <color_fragment>${FRAGMENT}`);
	};
	material.customProgramCacheKey = () => `${key}-patterns`;
	return material;
}
