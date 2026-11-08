// Where the plaza's strip goes at a table, from the page's shape alone: along a side on a screen in
// landscape at least SIDE_FROM wide, as a computer's, a tablet's turned sideways or Discord's pane
// on a computer, and along the top anywhere narrower, as on a phone, turned sideways too. A strip
// on top takes height the game needs, and a wide screen has width to spare. The strip on the side
// takes 40% of the width (App.svelte's --side), so from SIDE_FROM it's at least 384 px, enough to
// frame a table of six with their names apart, and the game keeps at least 576 px, more than a
// phone's whole width, which its screens are made for.
import type { Viewport } from './panelFold';

/**
 * The narrowest page, in CSS pixels, that takes the strip on the side in landscape. Phones turned
 * sideways are narrower, 640 to 932 px, and tablets turned sideways and computers wider.
 */
export const SIDE_FROM = 960;

/** Whether the strip goes on the side on a page `width` by `height` CSS pixels. */
export function stripOnSide(width: number, height: number): boolean {
	// Landscape as CSS has it: a square page is in portrait.
	return width > height && width >= SIDE_FROM;
}

export interface StripSide {
	/** A store's subscribe: calls `run` with whether the strip goes on the side, now and on changes. */
	subscribe(run: (side: boolean) => void): () => void;
	readonly side: boolean;
}

/** Follows the page's shape for as long as the page lives, telling only when the side changes. */
export function followStripSide(viewport: Viewport): StripSide {
	const now = (): boolean => stripOnSide(viewport.innerWidth, viewport.innerHeight);
	let side = now();
	const runs = new Set<(side: boolean) => void>();
	viewport.addEventListener('resize', () => {
		if (now() === side) return;
		side = !side;
		for (const run of [...runs]) run(side);
	});
	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: boolean): void => run(value);
			runs.add(entry);
			entry(side);
			return () => {
				runs.delete(entry);
			};
		},
		get side() {
			return side;
		},
	};
}
