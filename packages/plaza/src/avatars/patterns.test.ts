import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { instancedToon } from '../kit/instancedToon';
import { createMaterials } from '../kit/materials';
import { PATTERNS } from './design';
import { PATTERN_IDS, patterned, patternOf } from './patterns';

/** The shaders three.js would build `material` from, as its edits leave them. */
function compiled(material: THREE.Material): { vertex: string; fragment: string } {
	const toon = THREE.ShaderLib.toon;
	if (!toon) throw new Error('three.js has no toon shader');
	const { vertexShader, fragmentShader } = toon;
	const shader = { vertexShader, fragmentShader, uniforms: {} };
	material.onBeforeCompile(
		shader as unknown as THREE.WebGLProgramParametersWithUniforms,
		{} as THREE.WebGLRenderer,
	);
	return { vertex: shader.vertexShader, fragment: shader.fragmentShader };
}

describe('patterned', () => {
	const toon = () => instancedToon(createMaterials().gradientMap);

	it('draws the pattern over the instanced toon’s colors, from the body’s own place', () => {
		const { vertex, fragment } = compiled(patterned(toon()));
		// Each edit finds the place it goes in three.js's own shader.
		expect(vertex).toContain('attribute float iPattern;');
		expect(vertex).toContain('vSkin = position;');
		expect(vertex).toContain('vPatternColor = iCol1;');
		expect(vertex).toContain('vColor.rgb = iCol0');
		expect(fragment).toContain('float patternCover(vec3 p, float pattern)');
		expect(fragment).toMatch(/#include <color_fragment>\s*diffuseColor\.rgb = mix\(/);
	});

	it('is a program of its own, which the other parts never share', () => {
		const plain = toon();
		expect(patterned(toon()).customProgramCacheKey()).not.toBe(plain.customProgramCacheKey());
		expect(compiled(plain).fragment).not.toContain('patternCover');
	});

	it('numbers each pattern apart from the others and from none', () => {
		const numbers = PATTERNS.map((pattern) => PATTERN_IDS[pattern]);
		expect(new Set([0, ...numbers]).size).toBe(PATTERNS.length + 1);
		expect(
			patternOf({ color: '#fff', accessory: null, accent: '#fff', mood: 'happy', look: 0 }),
		).toBe(0);
	});
});
