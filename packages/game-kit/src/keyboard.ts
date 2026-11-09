// Where the phone's keyboard covers the page: the visible part of it (the visual viewport, where the
// browser has one) can be shorter than the page's own, and a field near its foot would be typed in
// blind. A game's field follows the visible part instead, with whatever the game pins to it, as the
// button that sends it, so that they stay in sight.

/** The page's height and the visible part of it, in CSS pixels. */
export interface Viewports {
	/** The page's own viewport, which fixed elements are placed in. */
	readonly layoutHeight: number;
	/** How far down the page the visible part starts. */
	readonly visibleTop: number;
	readonly visibleHeight: number;
}

/** How much of the page's foot the keyboard covers, in whole CSS pixels: 0 with none. */
export function keyboardCover({ layoutHeight, visibleTop, visibleHeight }: Viewports): number {
	return Math.max(0, Math.round(layoutHeight - visibleTop - visibleHeight));
}

export interface FollowOptions {
	/**
	 * Scroll into view only the control that has the focus, rather than the whole node, as one field
	 * of many over a bar that the keyboard lifts.
	 */
	readonly focused?: boolean;
}

/**
 * Keeps `node` in sight while the focus is in it: as the keyboard opens, or the visible part moves,
 * it marks the node with `data-keyboard` and sets `--keyboard` to how much the keyboard covers, for
 * its style to sit above it, and scrolls it into view, or only what has the focus. Returns the
 * function that stops it.
 */
export function followKeyboard(
	node: HTMLElement,
	{ focused: only = false }: FollowOptions = {},
): () => void {
	const { ownerDocument: document } = node;
	const window = document.defaultView;
	const visible = window?.visualViewport ?? null;
	let frame: number | undefined;

	const place = (): void => {
		frame = undefined;
		const focused = node.contains(document.activeElement);
		const cover =
			focused && visible
				? keyboardCover({
						layoutHeight: document.documentElement.clientHeight,
						visibleTop: visible.offsetTop,
						visibleHeight: visible.height,
					})
				: 0;
		node.style.setProperty('--keyboard', `${cover}px`);
		node.toggleAttribute('data-keyboard', cover > 0);
		// After the cover is set, so that the scroll lays the page out with it.
		if (focused) (only ? document.activeElement : node)?.scrollIntoView({ block: 'nearest' });
	};
	// Once per frame at most: the visible part moves on every frame while the keyboard slides.
	const soon = (): void => {
		if (window && frame === undefined) frame = window.requestAnimationFrame(place);
	};

	node.addEventListener('focusin', soon);
	node.addEventListener('focusout', soon);
	visible?.addEventListener('resize', soon);
	visible?.addEventListener('scroll', soon);
	return () => {
		if (window && frame !== undefined) window.cancelAnimationFrame(frame);
		node.removeEventListener('focusin', soon);
		node.removeEventListener('focusout', soon);
		visible?.removeEventListener('resize', soon);
		visible?.removeEventListener('scroll', soon);
	};
}
