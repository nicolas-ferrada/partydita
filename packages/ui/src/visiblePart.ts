// The part of the page that shows, for a layer that stands on the screen's foot: the browsers that
// cover the page with a phone's keyboard shrink the visible part, the visual viewport, and may move
// it down the page, while the page's own viewport stays as it was, so a layer on the page's foot
// would stay under the keyboard. Nothing while the page is zoomed in, where the visible part moves
// as the player looks around it, and the layer stays where it is on the page.

/** The visual viewport, as far as what shows of the page goes. */
export interface Viewport {
	readonly height: number;
	readonly offsetTop: number;
	readonly scale: number;
}

/** What shows of the page, in CSS pixels. */
export interface VisiblePart {
	/** Where it ends, from the page's top. */
	readonly foot: number;
	/** How tall it is. */
	readonly height: number;
}

/** What shows of the page, from `viewport`: nothing to go by while it's zoomed in. */
export function visiblePart(viewport: Viewport): VisiblePart | undefined {
	if (viewport.scale > 1) return undefined;
	return { foot: viewport.offsetTop + viewport.height, height: viewport.height };
}
