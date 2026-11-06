// Loads the plaza once the first screen is up, and says how it's going: loading, drawn or failed.
import type { Plaza, PlazaOptions } from '@partydita/plaza';

export type PlazaState =
	| { readonly kind: 'loading' }
	| { readonly kind: 'drawn'; readonly plaza: Plaza }
	| { readonly kind: 'failed' };

export interface PlazaLoader {
	/** Settles once the first screen has been painted. */
	readonly afterPaint: () => Promise<void>;
	/** Fetches the plaza's code and creates it in `host`, settling once it has drawn. */
	readonly create: (host: HTMLElement) => Promise<Plaza>;
}

/**
 * Loads the plaza into `host`, reporting each state after the first, which is loading. The
 * returned function stops it, and disposes of the plaza whenever it's there.
 */
export function loadPlaza(
	host: HTMLElement,
	loader: PlazaLoader,
	onState: (state: PlazaState) => void,
): () => void {
	let closed = false;
	let plaza: Plaza | undefined;
	loader
		.afterPaint()
		.then(() => (closed ? undefined : loader.create(host)))
		.then((created) => {
			if (!created) return;
			if (closed) {
				created.dispose();
				return;
			}
			plaza = created;
			onState({ kind: 'drawn', plaza: created });
		})
		.catch((error: unknown) => {
			if (closed) return;
			// The reason helps whoever tests on a device, and holds nothing about the player.
			console.warn('The plaza could not start:', error);
			onState({ kind: 'failed' });
		});
	return () => {
		closed = true;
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
	// A chunk of its own, so the plaza adds nothing to the entry but this loader.
	create: async (host) => (await import('@partydita/plaza')).createPlaza(host, options),
});
