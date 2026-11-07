import { describe, expect, it, vi } from 'vitest';
import {
	hasPerformanceCaveat,
	isSoftwareRenderer,
	rendererName,
	type ProbeCanvasMaker,
	type RendererInfo,
} from './software';

describe('isSoftwareRenderer', () => {
	it.each([
		// Chrome's, as WebGL names it before ANGLE and through it.
		'Google SwiftShader',
		'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
		'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver)',
		'Microsoft Basic Render Driver',
		'ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)',
		'llvmpipe (LLVM 15.0.7, 256 bits)',
		'ANGLE (Mesa, llvmpipe (LLVM 12.0.0, 256 bits), OpenGL 4.5 (Core Profile) Mesa 21.2.6)',
		'Gallium 0.4 on softpipe',
		'Software Rasterizer',
		'Mesa OffScreen',
		'GDI Generic',
		'Apple Software Renderer',
	])('knows %s draws on the CPU', (name) => {
		expect(isSoftwareRenderer(name)).toBe(true);
	});

	it('ignores the case', () => {
		expect(isSoftwareRenderer('GOOGLE SWIFTSHADER')).toBe(true);
	});

	it.each([
		'Adreno (TM) 830',
		'ANGLE (Qualcomm, Adreno (TM) 610, OpenGL ES 3.2)',
		'Mali-G57 MC2',
		'ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2)',
		'Apple GPU',
		'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)',
		'ANGLE (NVIDIA, NVIDIA GeForce RTX 5070 Ti (0x00002C05) Direct3D11 vs_5_0 ps_5_0, D3D11)',
		'ANGLE (AMD, AMD Radeon RX 6700 XT (0x000073DF) Direct3D11 vs_5_0 ps_5_0, D3D11)',
		'ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00003EA0) Direct3D11 vs_5_0 ps_5_0, D3D11)',
		'Intel(R) UHD Graphics 630',
		// Mesa drives real GPUs on Linux too.
		'Mesa Intel(R) UHD Graphics 620 (KBL GT2)',
		'AMD Radeon RX 6700 XT (radeonsi, navi22, LLVM 15.0.7, DRM 3.49, 6.1.0)',
		'PowerVR Rogue GE8320',
		'Samsung Xclipse 920',
		'Immortalis-G715',
	])('takes %s for a graphics card', (name) => {
		expect(isSoftwareRenderer(name)).toBe(false);
	});

	it('says nothing of a name a browser masks, or of none', () => {
		expect(isSoftwareRenderer('WebKit WebGL')).toBe(false);
		expect(isSoftwareRenderer('')).toBe(false);
	});
});

// The constants WebGL gives these parameters.
const RENDERER = 0x1f01;
const UNMASKED_RENDERER_WEBGL = 0x9246;

/** A context that answers `masked` for RENDERER and, with the extension, `unmasked`. */
function context(masked: unknown, unmasked?: unknown): RendererInfo {
	const values = new Map<number, unknown>([
		[RENDERER, masked],
		[UNMASKED_RENDERER_WEBGL, unmasked],
	]);
	return {
		RENDERER,
		getExtension: () => (unmasked === undefined ? null : { UNMASKED_RENDERER_WEBGL }),
		getParameter: (parameter) => values.get(parameter),
	};
}

describe('rendererName', () => {
	it('reads the graphics card’s own name where the browser tells it', () => {
		expect(rendererName(context('WebKit WebGL', 'Google SwiftShader'))).toBe('Google SwiftShader');
	});

	it('reads the name every page sees otherwise', () => {
		expect(rendererName(context('llvmpipe'))).toBe('llvmpipe');
	});

	it('is empty where the name isn’t text', () => {
		expect(rendererName(context(null))).toBe('');
	});
});

/** A page whose canvases answer `answer` for a context with no major caveat. */
function page(answer: 'context' | 'refused' | 'throws') {
	const loseContext = vi.fn();
	const getContext = vi.fn(() => {
		if (answer === 'throws') throw new Error('no WebGL');
		if (answer === 'refused') return null;
		return { getExtension: () => ({ loseContext }) } as unknown as WebGL2RenderingContext;
	});
	const document: ProbeCanvasMaker = { createElement: () => ({ getContext }) };
	return { document, getContext, loseContext };
}

describe('hasPerformanceCaveat', () => {
	it('asks for a WebGL2 context with no major performance caveat', () => {
		const { document, getContext } = page('context');
		hasPerformanceCaveat(document);
		expect(getContext).toHaveBeenCalledWith('webgl2', { failIfMajorPerformanceCaveat: true });
	});

	it('says no where the browser gives one, and lets it go at once', () => {
		const { document, loseContext } = page('context');
		expect(hasPerformanceCaveat(document)).toBe(false);
		expect(loseContext).toHaveBeenCalledOnce();
	});

	it('says yes where the browser refuses it', () => {
		expect(hasPerformanceCaveat(page('refused').document)).toBe(true);
	});

	it('says no, without throwing, where asking throws', () => {
		expect(hasPerformanceCaveat(page('throws').document)).toBe(false);
	});
});
