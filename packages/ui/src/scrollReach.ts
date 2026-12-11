// A part of the screen that scrolls, with no control in it for the focus to stop on, as a game's
// screen in the audience or the room's members seen from its audience, takes the focus itself while
// it scrolls: Tab and a gamepad's d-pad reach it, and the arrows and the d-pad scroll it
// (`scrollFocused`). Chrome and Firefox let Tab reach such a part on their own, Safari doesn't, and
// the d-pad, which goes from control to control, would never find it. While a control shows in it,
// or it fits, it takes none: the focus goes to its controls, as everywhere.
import type { Attachment } from 'svelte/attachments';
import { reachableControls } from './gamepad/focus';

// The overflows that scroll what doesn't fit, rather than show it or cut it.
const SCROLLS = /^(auto|scroll|overlay)$/;
// Less than a pixel over is a rounding, not something to scroll to. A whole pixel over is, as the
// browser has it: Chrome's Tab stops on the part, so the d-pad must reach it too.
const EPSILON = 1;

/** The part as far as this reads it, which a test can fake. */
export interface ScrollPart extends Pick<ParentNode, 'querySelectorAll'> {
	readonly scrollWidth: number;
	readonly scrollHeight: number;
	readonly clientWidth: number;
	readonly clientHeight: number;
}

/** Whether `part`, styled as `style` says, scrolls something now and holds no control. */
export function needsOwnFocus(
	part: ScrollPart,
	style: Pick<CSSStyleDeclaration, 'overflowX' | 'overflowY'>,
): boolean {
	const across = SCROLLS.test(style.overflowX) && part.scrollWidth - part.clientWidth >= EPSILON;
	const down = SCROLLS.test(style.overflowY) && part.scrollHeight - part.clientHeight >= EPSILON;
	return (across || down) && reachableControls(part).length === 0;
}

/** Keeps `part` in the Tab order and the d-pad's reach while it needs it, as it scrolls and changes. */
export const reachWhileScrolling: Attachment<HTMLElement> = (part) => {
	const window = part.ownerDocument.defaultView;
	if (window === null) return undefined;
	let frame: number | undefined;
	// Whether it took the focus's place itself, which it gives back as it goes.
	let taken = false;
	// The cover it's under, watched until it lifts, as when it comes in under a place that takes no
	// press until the player reaches it: it's read again then, though its size never changed.
	const lifts = new MutationObserver(() => later());
	const update = (): void => {
		frame = undefined;
		lifts.disconnect();
		// Under a cover that takes its controls out of reach by hand (inert.ts), it's left as the cover
		// keeps it.
		const cover = part.closest('[inert], [aria-hidden="true"]');
		if (cover !== null) {
			lifts.observe(cover, { attributes: true, attributeFilter: ['inert', 'aria-hidden'] });
			return;
		}
		const needs = needsOwnFocus(part, window.getComputedStyle(part));
		if (needs && !taken) part.tabIndex = 0;
		else if (!needs && taken) part.removeAttribute('tabindex');
		taken = needs;
	};
	// Once a frame at most, however much changes in it meanwhile.
	const later = (): void => {
		frame ??= window.requestAnimationFrame(update);
	};
	// Its own size, and what it holds, whose size is what scrolls.
	const sizes = new ResizeObserver(later);
	const watch = (): void => {
		sizes.disconnect();
		sizes.observe(part);
		for (const child of Array.from(part.children)) sizes.observe(child);
	};
	const changes = new MutationObserver(() => {
		watch();
		later();
	});
	changes.observe(part, {
		subtree: true,
		childList: true,
		attributes: true,
		attributeFilter: ['disabled', 'tabindex', 'hidden', 'inert'],
	});
	watch();
	update();
	return () => {
		if (frame !== undefined) window.cancelAnimationFrame(frame);
		sizes.disconnect();
		changes.disconnect();
		lifts.disconnect();
		if (taken) part.removeAttribute('tabindex');
	};
};

// How much of what shows a step of the d-pad scrolls: a held d-pad gets through a long part soon,
// and what was read last stays in sight.
const STEP = 0.5;

/** The focus's part as far as the d-pad's scroll reads it, which a test can fake. */
export interface FocusedPart extends ScrollPart {
	scrollTop: number;
	scrollLeft: number;
	scrollBy(options: ScrollToOptions): void;
}

/**
 * Scrolls the part that has the focus itself (`reachWhileScrolling`) a step `direction`, where it
 * scrolls that way and there's more of it to see, and says whether it did: then the focus stays,
 * and the d-pad leaves the part only once it has shown all of it that way.
 */
export function scrollFocused(
	window: Pick<Window, 'getComputedStyle'> & { readonly document: Pick<Document, 'activeElement'> },
	direction: 'up' | 'down' | 'left' | 'right',
): boolean {
	const part = window.document.activeElement as unknown as FocusedPart | null;
	if (!part || typeof part.scrollBy !== 'function') return false;
	const style = window.getComputedStyle(part as unknown as Element);
	if (!needsOwnFocus(part, style)) return false;
	const down = direction === 'up' || direction === 'down';
	if (!SCROLLS.test(down ? style.overflowY : style.overflowX)) return false;
	const forward = direction === 'down' || direction === 'right';
	const at = down ? part.scrollTop : part.scrollLeft;
	const end = down ? part.scrollHeight - part.clientHeight : part.scrollWidth - part.clientWidth;
	if (forward ? at >= end - EPSILON : at <= EPSILON) return false;
	const step = Math.max(1, Math.round((down ? part.clientHeight : part.clientWidth) * STEP));
	part.scrollBy(down ? { top: forward ? step : -step } : { left: forward ? step : -step });
	return true;
}
