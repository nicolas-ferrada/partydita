// What sticks over the foot of what scrolls, as a lobby's Start bar, hides a control that the focus
// moves to under it, ring and all: browsers scroll the focus into view only where it's out of what
// scrolls, and the bar is in it. They keep it clear of the foot that what scrolls says is padded
// (scroll-padding), from the keyboard and from a script alike, so the bar pads it with its own
// height while it's there. A tap or a click scrolls nothing, so a press lands where it was aimed.
// The bar's own controls sit in that padding, always in sight, and the focus on them would scroll
// what's under the bar for nothing: they count their scroll area as far up as the padding goes
// (`--focus-clear`, which the bar's style reads), so that it scrolls nothing.

/** Room past a control for its focus ring, which reaches up to 6 px out of it. */
export const RING_ROOM = 12;

/**
 * The element `node` sticks in as it scrolls: its nearest ancestor that clips what overflows it,
 * scrolled or not, as a sticky element's is, or the page's root.
 */
function scrollerOf(node: HTMLElement): HTMLElement {
	const { ownerDocument: document } = node;
	const window = document.defaultView;
	for (let parent = node.parentElement; parent !== null; parent = parent.parentElement) {
		const overflow = window?.getComputedStyle(parent).overflowY ?? 'visible';
		if (overflow !== 'visible' && overflow !== 'clip') return parent;
	}
	return document.documentElement;
}

/**
 * Keeps the focus clear of `foot`, which sticks over the foot of what scrolls: pads that foot by
 * `foot`'s height and room for a focus ring, and tells `foot` as much (`--focus-clear`), following
 * its height as what it holds changes. Returns the function that stops it, which gives what scrolls
 * its own padding back.
 */
export function keepFocusClear(foot: HTMLElement): () => void {
	const scroller = scrollerOf(foot);
	const own = scroller.style.scrollPaddingBottom;
	const fit = (): void => {
		// A sticky foot stops at what scrolls' own padding, over its foot: the clear reaches past it.
		const padded =
			Number.parseFloat(
				foot.ownerDocument.defaultView?.getComputedStyle(scroller).paddingBottom ?? '',
			) || 0;
		const clear = `${foot.offsetHeight + padded + RING_ROOM}px`;
		scroller.style.scrollPaddingBottom = clear;
		foot.style.setProperty('--focus-clear', clear);
	};
	fit();
	const Observer = foot.ownerDocument.defaultView?.ResizeObserver;
	const observer = Observer === undefined ? undefined : new Observer(fit);
	// The bar's own padding changes at a breakpoint while what it holds doesn't: its border box
	// follows both, as `offsetHeight` does.
	observer?.observe(foot, { box: 'border-box' });
	return () => {
		observer?.disconnect();
		scroller.style.scrollPaddingBottom = own;
		foot.style.removeProperty('--focus-clear');
	};
}
