// What the page is laid out for, from its shape alone: a computer's on a page in landscape as big as a
// Discord window on a laptop, the plaza a column at its left and the game's panel beside it; and a
// phone's anywhere else, turned sideways too, the strip along the top. The theme's sizes follow it,
// and the screens' layouts with them. And how big the interface draws: a quarter bigger on a big
// computer's screen. Told at once, before the first screen mounts, and again only as either changes,
// not on every resize.
import type { Layout } from '@partydita/ui/theme';

/**
 * The narrowest and the shortest page laid out as a computer's, in CSS pixels: a Discord window on a
 * laptop, about 1000×600, takes it, and a phone turned sideways, up to about 932×430, doesn't. The
 * design's own breakpoint rather than a sum of sizes, which would land on a phone's width: a
 * computer's table fits within it, the plaza's column at its narrowest and a game's column beside
 * it with room around it, as its tests check.
 */
export const COMPUTER_FROM = { width: 960, height: 520 } as const;

/**
 * How much bigger the interface draws on a big computer's screen, and the least it then lays out as,
 * in CSS pixels: the size a computer's screens are designed at. So it grows from a 1600×900 page,
 * and a 1920×1080 screen lays out as 1536×864, as the founder's design draws it: a big screen shows
 * a game rather than a small page in a big sky.
 */
export const BIG_SCALE = 1.25;
export const BIG_LAYOUT = { width: 1280, height: 720 } as const;

/** What the page is laid out for, and how many of its CSS pixels each of the interface's takes. */
export interface PageShape {
	readonly layout: Layout;
	readonly scale: number;
}

/** What a page `width` by `height` CSS pixels is laid out for. */
export function layoutFor(width: number, height: number): Layout {
	// Landscape as CSS has it: a square page is in portrait.
	return width > height && width >= COMPUTER_FROM.width && height >= COMPUTER_FROM.height
		? 'computer'
		: 'phone';
}

/**
 * What a page `width` by `height` CSS pixels is laid out for, and how big its interface draws, in a
 * browser that draws the page's zoom as the standard says (`zooms`), and at the screen's own size in
 * one that doesn't.
 */
export function shapeFor(width: number, height: number, zooms = true): PageShape {
	const layout = layoutFor(width, height);
	const big =
		zooms &&
		layout === 'computer' &&
		width / BIG_SCALE >= BIG_LAYOUT.width &&
		height / BIG_SCALE >= BIG_LAYOUT.height;
	return { layout, scale: big ? BIG_SCALE : 1 };
}

/** The page's window, which says its size and when it changes. */
export type Viewport = EventTarget & {
	readonly innerWidth: number;
	readonly innerHeight: number;
};

export interface PageLayout {
	/** A store's subscribe: calls `run` with the page's shape, now and on changes. */
	subscribe(run: (shape: PageShape) => void): () => void;
	readonly current: PageShape;
}

/**
 * Follows the page's shape for as long as the page lives, telling only when its layout or its scale
 * changes. The window's size is the screen's, whatever the interface draws at. Whether the browser
 * draws the page's zoom as the standard says (`zooms`) is asked once, as the page first gets as big
 * as grows it: a phone never asks.
 */
export function followLayout(viewport: Viewport, zooms: () => boolean = () => true): PageLayout {
	let drawn: boolean | undefined;
	const now = (): PageShape => {
		const { innerWidth: width, innerHeight: height } = viewport;
		const shape = shapeFor(width, height);
		if (shape.scale === 1) return shape;
		drawn ??= zooms();
		return drawn ? shape : shapeFor(width, height, false);
	};
	let current = now();
	const runs = new Set<(shape: PageShape) => void>();
	viewport.addEventListener('resize', () => {
		const next = now();
		if (next.layout === current.layout && next.scale === current.scale) return;
		current = next;
		for (const run of [...runs]) run(current);
	});
	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: PageShape): void => run(value);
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
