// Whether who's in the room shows in its panel, from the page's shape, as the page starts and each
// time the screen turns. In landscape, who's in the room fits one line, so the panel unfolded ends
// at about the same height under the bar on any screen. On one shorter than SHORT_LANDSCAPE, as a
// phone turned sideways, that's more of the screen than it takes on any phone in portrait, and a
// member's name beside the player hides under it: the panel starts folded there, and unfolded
// anywhere else. Between turns, it stays as the player leaves it.
import type { Menu } from './menu';

/**
 * The height, in CSS pixels, from which a page in landscape is tall enough for the panel to start
 * unfolded. Phones turned sideways are shorter, tablets and computers taller.
 */
export const SHORT_LANDSCAPE = 480;

/** Whether the panel starts folded on a page `width` by `height` CSS pixels. */
export function startsFolded(width: number, height: number): boolean {
	// Landscape as CSS has it: a square page is in portrait.
	return width > height && height < SHORT_LANDSCAPE;
}

/** The page's window, which says its size and when it changes. */
export type Viewport = EventTarget & {
	readonly innerWidth: number;
	readonly innerHeight: number;
};

/**
 * Folds or unfolds the panel for the page's shape now, and again, once, each time the page turns
 * between portrait and landscape: a resize that keeps its orientation leaves the player's fold as
 * it is. Returns the function that stops following the page.
 */
export function foldForShape(viewport: Viewport, unfolded: Pick<Menu, 'setOpen'>): () => void {
	const landscape = (): boolean => viewport.innerWidth > viewport.innerHeight;
	const apply = (): void =>
		unfolded.setOpen(!startsFolded(viewport.innerWidth, viewport.innerHeight));
	let wasLandscape = landscape();
	apply();
	const onResize = (): void => {
		if (landscape() === wasLandscape) return;
		wasLandscape = !wasLandscape;
		apply();
	};
	viewport.addEventListener('resize', onResize);
	return () => {
		viewport.removeEventListener('resize', onResize);
	};
}
