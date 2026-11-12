// What the page is laid out for, from its shape alone: a computer's on a page in landscape as wide as
// the computer's table needs, the plaza a column at its left and the game's panel beside it; and a
// phone's anywhere else, turned sideways too, the strip along the top. The theme's sizes follow it,
// and the screens' layouts with them. Told at once, before the first screen mounts, and again only
// as it changes, not on every resize.
import { COLUMN_WIDTH } from '@partydita/game-kit/column';
import type { Layout } from '@partydita/ui';
import { SIZE } from '@partydita/ui/theme';

/**
 * The narrowest page a computer's table fits, in CSS pixels: the plaza's column, the gap beside it,
 * the game's panel, as wide as a game's column with half a gap of room on each side, and the gap at
 * the screen's edge. 1032 px: computers' screens and windows from 1280 px wide take it, and tablets
 * turned sideways at 1024×768, and phones, turned sideways too, keep the phone's.
 */
export const COMPUTER_FROM = SIZE.plazaColumn + COLUMN_WIDTH + 3 * SIZE.inset.computer;

/** What a page `width` by `height` CSS pixels is laid out for. */
export function layoutFor(width: number, height: number): Layout {
	// Landscape as CSS has it: a square page is in portrait.
	return width > height && width >= COMPUTER_FROM ? 'computer' : 'phone';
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
