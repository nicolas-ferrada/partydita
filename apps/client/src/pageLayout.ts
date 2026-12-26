// What the page is laid out for, from its shape alone: a computer's on a page in landscape as big as a
// Discord window on a laptop, the plaza a column at its left and the game's panel beside it; and a
// phone's anywhere else, turned sideways too, the strip along the top. The theme's sizes follow it,
// and the screens' layouts with them. And how big the interface draws: on a big computer's screen,
// laid out no smaller than the size it grows past and scaled to fit, times the size the player makes
// it. Told at once, before the first screen mounts, and again only as any of it changes.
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
 * The size a computer's page grows its interface past, in CSS pixels: a bigger page draws as one this
 * size scaled to fit it, never laid out smaller. A 1920×1080 screen lays out as 1440×810 drawn 1.333
 * times bigger, so that a big screen shows a game rather than a small page in a big sky, without
 * drawing it as big as the screens' own 1280×720 would. A page up to this size, down to
 * `COMPUTER_FROM`, lays out at its own size, as the screens are designed to.
 */
export const GROWS_PAST = { width: 1440, height: 810 } as const;
/** The biggest screen the interface grows with by itself, in CSS pixels: a bigger one draws as this. */
const GROWS_UP_TO = { width: 3840, height: 2160 } as const;
/** The most the interface grows by itself: as on a 3840×2160 screen, about 2.67 times. */
export const MOST_SCALE = Math.min(
	GROWS_UP_TO.width / GROWS_PAST.width,
	GROWS_UP_TO.height / GROWS_PAST.height,
);
/**
 * The least the page lays out at as the player makes the interface bigger, in CSS pixels: as wide
 * as WCAG's reflow asks a page to work at, and as tall as a computer's screen at 200% zoom, each the
 * size a zoomed look of the accessibility check lays the page out at. A page already under it keeps
 * its own size.
 */
export const LEAST_LAID_OUT = { width: 320, height: 360 } as const;
/**
 * The heights at or under which a page is short for some of what it holds, laid out, in CSS pixels,
 * as the root says them (`data-short`, from the tallest): the CSS that lays a short page out
 * otherwise asks the root rather than a media query, which the browser answers for the screen,
 * bigger than the page lays out at wherever the interface draws bigger.
 */
export const SHORT_AT = [700, 600, 500] as const;
/** The one of them at or under which a game that needs a phone's height gets the plaza's too. */
export const SHORT_GAME = SHORT_AT[1];
/**
 * A phone turned sideways, laid out, in CSS pixels: a page laid out as a phone's, wider than tall, at
 * least this wide and at most this tall. From an old phone's 568×320, less its browser's bars, up to
 * about 932×430; and one held upright is never as wide, however little its keyboard leaves of it.
 */
export const SIDEWAYS = { width: 480, height: 500 } as const;
// The scale, rounded down to this step, so that the page never lays out a fraction under the size it
// grows past, and the root says it in a few digits.
const SCALE_STEP = 1000;

/** What the page is laid out for, and how many of its CSS pixels each of the interface's takes. */
export interface PageShape {
	readonly layout: Layout;
	readonly scale: number;
	/** Each of `SHORT_AT` the page is at or under, laid out. */
	readonly short: readonly number[];
	/** A phone turned sideways (`SIDEWAYS`), whose height a game has to itself. */
	readonly sideways: boolean;
}

/** What a page `width` by `height` CSS pixels is laid out for. */
export function layoutFor(width: number, height: number): Layout {
	// Landscape as CSS has it: a square page is in portrait.
	return width > height && width >= COMPUTER_FROM.width && height >= COMPUTER_FROM.height
		? 'computer'
		: 'phone';
}

/**
 * What a page `width` by `height` CSS pixels is laid out for, and how big its interface draws, the
 * player making it `size` times as big as it draws by itself, in a browser that draws the page's
 * zoom as the standard says (`zooms`), and at the screen's own size in one that doesn't. The layout
 * is the one the page lays out at: a computer's screen made big enough lays out as a phone's.
 */
export function shapeFor(width: number, height: number, zooms = true, size = 1): PageShape {
	const scale = zooms ? scaleFor(width, height, size) : 1;
	const laidOut = { width: width / scale, height: height / scale };
	const layout = layoutFor(laidOut.width, laidOut.height);
	return {
		layout,
		scale,
		short: SHORT_AT.filter((step) => laidOut.height <= step),
		sideways:
			layout === 'phone' &&
			laidOut.width > laidOut.height &&
			laidOut.width >= SIDEWAYS.width &&
			laidOut.height <= SIDEWAYS.height,
	};
}

/** How big the interface draws on a page `width` by `height`, made `size` times as big. */
function scaleFor(width: number, height: number, size: number): number {
	const fits =
		layoutFor(width, height) === 'computer'
			? Math.min(MOST_SCALE, Math.min(width / GROWS_PAST.width, height / GROWS_PAST.height))
			: 1;
	const own = Math.max(1, fits);
	const most = Math.max(
		own,
		Math.min(width / LEAST_LAID_OUT.width, height / LEAST_LAID_OUT.height),
	);
	return Math.floor(Math.min(own * size, most) * SCALE_STEP) / SCALE_STEP;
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

/** The page's layout as whoever assembles the page follows it: the size the player makes it too. */
export interface FollowedLayout extends PageLayout {
	/** Makes the interface `size` times as big as it draws by itself. */
	setSize(size: number): void;
}

const same = (a: PageShape, b: PageShape): boolean =>
	a.layout === b.layout &&
	a.scale === b.scale &&
	a.short.join() === b.short.join() &&
	a.sideways === b.sideways;

/**
 * Follows the page's shape for as long as the page lives, telling only when its layout, its scale, how
 * short it is or whether it's sideways changes, the interface made `size` times as big as it draws by
 * itself until the player changes it. The window's size is the screen's, whatever the interface draws
 * at. Whether the browser draws the page's zoom as the standard says (`zooms`) is asked once, as the
 * page first gets as big as grows it, or the player makes it bigger: a phone left as it is never asks.
 */
export function followLayout(
	viewport: Viewport,
	zooms: () => boolean = () => true,
	size = 1,
): FollowedLayout {
	let drawn: boolean | undefined;
	let made = size;
	const now = (): PageShape => {
		const { innerWidth: width, innerHeight: height } = viewport;
		const shape = shapeFor(width, height, true, made);
		if (shape.scale === 1) return shape;
		drawn ??= zooms();
		return drawn ? shape : shapeFor(width, height, false);
	};
	let current = now();
	const runs = new Set<(shape: PageShape) => void>();
	const follow = (): void => {
		const next = now();
		if (same(next, current)) return;
		current = next;
		for (const run of [...runs]) run(current);
	};
	viewport.addEventListener('resize', follow);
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
		setSize(next) {
			made = next;
			follow();
		},
	};
}
