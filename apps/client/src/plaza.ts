// Loads the plaza once the first screen is up, and says how it's going: loading, drawn, or the 2D
// plaza where the 3D one can't draw.
import type { Plaza, PlazaOptions, QualitySetting } from '@partydita/plaza';
import { hasWebGL2 } from './webgl2';

export type PlazaState =
	| { readonly kind: 'loading' }
	| { readonly kind: 'drawn'; readonly plaza: Plaza }
	/** The 2D plaza: the device has no WebGL2, or the 3D plaza failed to start or lost its context. */
	| { readonly kind: '2d' };

export interface PlazaLoader {
	/** Settles once the first screen has been painted. */
	readonly afterPaint: () => Promise<void>;
	/** Whether the device can draw the 3D plaza. Where it can't, its code is never fetched. */
	readonly canDraw: () => boolean;
	/** Fetches the plaza's code and creates it in `host` at `quality`, settling once it has drawn. */
	readonly create: (host: HTMLElement, quality: QualitySetting) => Promise<Plaza>;
}

/**
 * Loads the plaza into `host` at `quality`, reporting each state after the first, which is
 * loading. Whatever keeps the 3D plaza from drawing ends in the 2D one: no WebGL2, a failure to
 * load or create it, or its WebGL context lost for good, after which it's disposed of. The returned
 * function stops it, and disposes of the plaza whenever it's there.
 */
export function loadPlaza(
	host: HTMLElement,
	loader: PlazaLoader,
	quality: QualitySetting,
	onState: (state: PlazaState) => void,
): () => void {
	let closed = false;
	let plaza: Plaza | undefined;
	let unwatch: (() => void) | undefined;

	/** Shows the 2D plaza, and disposes of the 3D one if there is one. */
	const fallBack = (): void => {
		if (closed) return;
		const gone = plaza;
		plaza = undefined;
		unwatch?.();
		unwatch = undefined;
		// Reported first, so that whoever drives the plaza lets it go before it's disposed of.
		onState({ kind: '2d' });
		gone?.dispose();
	};

	loader
		.afterPaint()
		.then(() => {
			if (closed) return undefined;
			if (loader.canDraw()) return loader.create(host, quality);
			fallBack();
			return undefined;
		})
		.then((created) => {
			if (!created) return;
			if (closed) {
				created.dispose();
				return;
			}
			plaza = created;
			onState({ kind: 'drawn', plaza: created });
			// After the report, since a plaza already lost for good calls back at once.
			if (plaza === created) {
				unwatch = created.onLost(() => {
					// The reason helps whoever tests on a device, and holds nothing about the player.
					console.warn('The plaza lost its WebGL context, and it was not restored.');
					fallBack();
				});
			}
		})
		.catch((error: unknown) => {
			if (closed) return;
			console.warn('The plaza could not start:', error);
			fallBack();
		});
	return () => {
		closed = true;
		unwatch?.();
		unwatch = undefined;
		plaza?.dispose();
		plaza = undefined;
	};
}

/** The browser's loader, which creates the plaza with `options`. */
export const browserLoader = (options: PlazaOptions): PlazaLoader => ({
	// A frame, then a task: the browser paints in between.
	afterPaint: () =>
		new Promise((resolve) => {
			requestAnimationFrame(() => setTimeout(resolve, 0));
		}),
	// Asked after the first paint, which creating a context could hold up.
	canDraw: () => hasWebGL2(document),
	// A chunk of its own, so the plaza adds nothing to the entry but this loader.
	create: async (host, quality) =>
		(await import('@partydita/plaza')).createPlaza(host, { ...options, quality }),
});
