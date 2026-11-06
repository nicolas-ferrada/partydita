// Whether the device can draw WebGL2, which the 3D plaza needs: asked of a canvas of its own, so
// that the plaza's code is fetched only where it can draw.

/** What the probe needs of a page: a canvas to ask. */
export interface CanvasMaker {
	createElement(tag: 'canvas'): { getContext(type: 'webgl2'): WebGL2RenderingContext | null };
}

/** Whether `document` can create a WebGL2 context. The one it creates is let go at once. */
export function hasWebGL2(document: CanvasMaker): boolean {
	try {
		const context = document.createElement('canvas').getContext('webgl2');
		if (!context) return false;
		const usable = !context.isContextLost();
		// Now rather than when it's collected: a browser keeps only a few contexts, and past that it
		// takes the oldest one away, which could be the plaza's.
		context.getExtension('WEBGL_lose_context')?.loseContext();
		return usable;
	} catch {
		// Whatever goes wrong asking means the plaza can't draw here.
		return false;
	}
}
