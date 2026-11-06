// Whether WebGL draws without the graphics card, on the CPU: told by the renderer's name, and by a
// probe context that refuses a major performance caveat. Both are needed, since each misses cases
// the other catches.

/**
 * Words in the names of the renderers that draw on the CPU, lowercase. A real GPU's name never has
 * them: "Mesa" alone names Linux's drivers for real GPUs too, so only its offscreen renderer is
 * here.
 */
const SOFTWARE_RENDERERS = [
	// Chrome's, and so Discord's with hardware acceleration off, and headless Chromium's.
	'swiftshader',
	// Windows' own, where the graphics card has no driver or is turned off.
	'basic render driver',
	// Mesa's, on Linux and in virtual machines.
	'llvmpipe',
	'softpipe',
	'software rasterizer',
	'mesa offscreen',
	// Windows' OpenGL 1.1 fallback.
	'gdi generic',
	// macOS's.
	'apple software renderer',
] as const;

/** Whether `renderer`, a WebGL renderer's name, names one that draws on the CPU. */
export function isSoftwareRenderer(renderer: string): boolean {
	const name = renderer.toLowerCase();
	return SOFTWARE_RENDERERS.some((software) => name.includes(software));
}

/** What the name is read from: a WebGL context. */
export interface RendererInfo {
	readonly RENDERER: number;
	getExtension(
		name: 'WEBGL_debug_renderer_info',
	): { readonly UNMASKED_RENDERER_WEBGL: number } | null;
	getParameter(parameter: number): unknown;
}

/**
 * The renderer's name: the graphics card's own where the browser tells it, and otherwise the one
 * it shows every page, which some browsers fill with the card's.
 */
export function rendererName(context: RendererInfo): string {
	const info = context.getExtension('WEBGL_debug_renderer_info');
	const name = context.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : context.RENDERER);
	return typeof name === 'string' ? name : '';
}

/** What the probe needs of a page: a canvas to ask. */
export interface ProbeCanvasMaker {
	createElement(tag: 'canvas'): {
		getContext(
			type: 'webgl2',
			options: { failIfMajorPerformanceCaveat: true },
		): WebGL2RenderingContext | null;
	};
}

/**
 * Whether the browser refuses `document` a WebGL2 context that would be much slower than usual,
 * as it does where it draws on the CPU. The one it creates is let go at once.
 */
export function hasPerformanceCaveat(document: ProbeCanvasMaker): boolean {
	try {
		const context = document
			.createElement('canvas')
			.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
		if (!context) return true;
		// Now rather than when it's collected: a browser keeps only a few contexts, and past that it
		// takes the oldest one away, which could be the plaza's.
		context.getExtension('WEBGL_lose_context')?.loseContext();
		return false;
	} catch {
		// Whatever goes wrong asking says nothing about how fast it draws.
		return false;
	}
}
