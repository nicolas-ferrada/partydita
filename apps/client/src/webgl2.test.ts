import { describe, expect, it, vi } from 'vitest';
import { hasWebGL2, type CanvasMaker } from './webgl2';

/** A page whose canvases answer `context` for WebGL2, and the count of contexts let go. */
function page(context: { lost: boolean } | null | 'throws') {
	const loseContext = vi.fn();
	const document: CanvasMaker = {
		createElement: () => ({
			getContext() {
				if (context === 'throws') throw new Error('no WebGL');
				if (context === null) return null;
				return {
					isContextLost: () => context.lost,
					getExtension: () => ({ loseContext }),
				} as unknown as WebGL2RenderingContext;
			},
		}),
	};
	return { document, loseContext };
}

describe('hasWebGL2', () => {
	it('says yes where a WebGL2 context can be created, and lets it go at once', () => {
		const { document, loseContext } = page({ lost: false });
		expect(hasWebGL2(document)).toBe(true);
		expect(loseContext).toHaveBeenCalledOnce();
	});

	it('says no where there is no WebGL2', () => {
		expect(hasWebGL2(page(null).document)).toBe(false);
	});

	it('says no for a context that comes lost, and lets it go too', () => {
		const { document, loseContext } = page({ lost: true });
		expect(hasWebGL2(document)).toBe(false);
		expect(loseContext).toHaveBeenCalledOnce();
	});

	it('says no, without throwing, where asking throws', () => {
		expect(hasWebGL2(page('throws').document)).toBe(false);
	});
});
