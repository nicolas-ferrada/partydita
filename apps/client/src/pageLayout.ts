// What the page is laid out for, from its shape alone: a computer's on a page in landscape as big as a
// Discord window on a laptop, the plaza a column at its left and the game's panel beside it; and a
// phone's anywhere else, turned sideways too, the strip along the top. The theme's sizes follow it,
// and the screens' layouts with them. Told at once, before the first screen mounts, and again only
// as it changes, not on every resize.
import type { Layout } from '@partydita/ui';

/**
 * The narrowest and the shortest page laid out as a computer's, in CSS pixels: a Discord window on a
 * laptop, about 1000×600, takes it, and a phone turned sideways, up to about 932×430, doesn't. The
 * design's own breakpoint rather than a sum of sizes, which would land on a phone's width: a
 * computer's table fits within it, the plaza's column at its narrowest and a game's column beside
 * it with room around it, as its tests check.
 */
export const COMPUTER_FROM = { width: 960, height: 520 } as const;

/** What a page `width` by `height` CSS pixels is laid out for. */
export function layoutFor(width: number, height: number): Layout {
	// Landscape as CSS has it: a square page is in portrait.
	return width > height && width >= COMPUTER_FROM.width && height >= COMPUTER_FROM.height
		? 'computer'
		: 'phone';
}

/** The page's window, which says its size and when it changes. */
export type Viewport = EventTarget & {
	readonly innerWidth: number;
	readonly innerHeight: number;
};

export interface PageLayout {
	/** A store's subscribe: calls `run` with what the page is laid out for, now and on changes. */
	subscribe(run: (layout: Layout) => void): () => void;
	readonly current: Layout;
}

/** Follows the page's shape for as long as the page lives, telling only when its layout changes. */
export function followLayout(viewport: Viewport): PageLayout {
	const now = (): Layout => layoutFor(viewport.innerWidth, viewport.innerHeight);
	let current = now();
	const runs = new Set<(layout: Layout) => void>();
	viewport.addEventListener('resize', () => {
		const next = now();
		if (next === current) return;
		current = next;
		for (const run of [...runs]) run(current);
	});
	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: Layout): void => run(value);
			runs.add(entry);
			entry(current);
			return () => {
				runs.delete(entry);
			};
		},
		get current() {
			return current;
		},
	};
}
