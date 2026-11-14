// A finger's swipe down that closes a sheet, or what closes as one, as the table's panel goes back
// to the plaza, on a phone's layout, where they come up from the screen's foot: an extra, since
// "Close", Escape and a controller's B close them all the same. It starts as a finger that lands on
// its head, or over it as on a sheet's handle, moves down, or one that lands anywhere in it while
// all that scrolls under the finger shows its top. What moves follows the finger, drawn where it is
// by a transform, and as the finger lets go, it closes or springs back as `swipeCloses` says, its
// own transition taking it back or away. With less motion, nothing follows the finger, and it
// closes at once as the finger lets go, where it would. A finger that moves any other way, as up
// to scroll or across, and a second finger, to zoom, are the browser's, as ever.
//
// While it swipes, the touch's moves are cancelled from the first, which the browser waits on
// before it scrolls, so that it neither scrolls nor refreshes the page meanwhile. `touch-action`
// can't say it: it's read as the finger lands, before it moves either way, and Safari has no
// direction of its own in it.
import type { Attachment } from 'svelte/attachments';
import { SWIPE_LEAST, swipeCloses, swipeSpeed, type SwipePoint } from './swipe';

export interface SwipeDownOptions {
	/** Closes it, as its "Close" does. */
	readonly close: () => void;
	/** Whether a swipe may close it now: always, unless this says. */
	readonly can?: (() => boolean) | undefined;
	/** Its head: a swipe that starts on it, or over it, moves it however what it holds is scrolled. */
	readonly grip?: (() => Element | null | undefined) | undefined;
	/** What follows the finger, itself unless this says: the swipe still measures its own height. */
	readonly moves?: (() => HTMLElement | null | undefined) | undefined;
}

// The overflows a finger scrolls, rather than show it or cut it.
const SCROLLS = /^(auto|scroll|overlay)$/;
// Less than a pixel down is a rounding, and Safari's bounce at the top goes under zero.
const EPSILON = 1;
// The finger's points kept for its speed: more than its span ever holds.
const KEPT = 24;

/** Each element a swipe closes, so that one inside another, as a sheet in the table, is its own. */
const swiped = new WeakSet<Element>();

/** An element as far as `scrolledToTop` reads it, which a test can fake. */
export interface ScrollingPart {
	readonly parentElement: ScrollingPart | null;
	readonly scrollTop: number;
}

/**
 * Whether everything that scrolls up and down from `from` to `to`, both included, shows its top,
 * styled as `styleOf` says.
 */
export function scrolledToTop<Part extends ScrollingPart>(
	from: Part,
	to: Part,
	styleOf: (part: Part) => Pick<CSSStyleDeclaration, 'overflowY'>,
): boolean {
	for (let part: Part | null = from; part !== null; part = part.parentElement as Part | null) {
		if (part.scrollTop > EPSILON && SCROLLS.test(styleOf(part).overflowY)) return false;
		if (part === to) break;
	}
	return true;
}

// A finger on it, from where it landed: waiting for its first move, or swiping it.
interface Press {
	readonly id: number;
	readonly x: number;
	readonly y: number;
	readonly height: number;
	readonly moves: HTMLElement;
	readonly points: SwipePoint[];
	swiping: boolean;
	// Whether it holds the finger's events, once it went far enough to be a swipe.
	held: boolean;
	// Whether what moves has a transform of the swipe's on it.
	drawn: boolean;
}

/** Closes what it's attached to with a finger's swipe down, as `options` says. */
export function swipeDown(options: SwipeDownOptions): Attachment<HTMLElement> {
	return (element) => {
		const window = element.ownerDocument.defaultView;
		if (window === null) return undefined;
		swiped.add(element);
		let press: Press | null = null;

		// The finger lets go, or the swipe is given up: what moved goes where its own style says,
		// with its own transition, and it closes where it should and still may.
		const end = (closes: boolean): void => {
			const ended = press;
			press = null;
			if (ended === null) return;
			if (ended.drawn) {
				ended.moves.style.removeProperty('transform');
				ended.moves.style.removeProperty('transition');
			}
			if (ended.held && element.hasPointerCapture(ended.id)) {
				element.releasePointerCapture(ended.id);
			}
			if (closes && (options.can?.() ?? true)) options.close();
		};

		// On its first move, a finger going down swipes, and one going any other way is the browser's.
		const decide = (x: number, y: number): void => {
			if (press === null || press.swiping) return;
			const across = x - press.x;
			const down = y - press.y;
			if (across === 0 && down === 0) return;
			if (down > 0 && down >= Math.abs(across)) press.swiping = true;
			else press = null;
		};

		const follow = (y: number, at: number): void => {
			if (press === null || !press.swiping) return;
			const distance = Math.max(0, y - press.y);
			press.points.push({ y, at });
			if (press.points.length > KEPT) press.points.shift();
			// From here on, the finger is the swipe's, wherever it goes, and lets go here.
			if (!press.held && distance >= SWIPE_LEAST) {
				press.held = true;
				element.setPointerCapture(press.id);
			}
			// With less motion, nothing follows the finger: it closes, or not, as it lets go.
			if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
			press.drawn = true;
			press.moves.style.transition = 'none';
			press.moves.style.transform = `translateY(${distance}px)`;
		};

		const down = (event: PointerEvent): void => {
			// A second finger gives the swipe up, to the browser's zoom.
			if (press !== null) {
				end(false);
				if (!event.isPrimary) return;
			}
			if (event.pointerType !== 'touch' || !event.isPrimary) return;
			if (element.closest('[data-layout="computer"]') !== null) return;
			if (options.can && !options.can()) return;
			const target = event.target instanceof Element ? event.target : element;
			let own: Element | null = target;
			while (own !== null && !swiped.has(own)) own = own.parentElement;
			if (own !== element) return;
			const grip = options.grip?.();
			const gripped = grip != null && event.clientY <= grip.getBoundingClientRect().bottom;
			if (!gripped && !scrolledToTop(target, element, (part) => window.getComputedStyle(part))) {
				return;
			}
			press = {
				id: event.pointerId,
				x: event.clientX,
				y: event.clientY,
				height: element.getBoundingClientRect().height,
				moves: options.moves?.() ?? element,
				points: [{ y: event.clientY, at: event.timeStamp }],
				swiping: false,
				held: false,
				drawn: false,
			};
		};

		const move = (event: PointerEvent): void => {
			if (press === null || event.pointerId !== press.id) return;
			decide(event.clientX, event.clientY);
			follow(event.clientY, event.timeStamp);
		};

		const up = (event: PointerEvent): void => {
			if (press === null || event.pointerId !== press.id) return;
			if (!press.swiping) {
				press = null;
				return;
			}
			press.points.push({ y: event.clientY, at: event.timeStamp });
			end(
				swipeCloses({
					distance: Math.max(0, event.clientY - press.y),
					height: press.height,
					speed: swipeSpeed(press.points),
				}),
			);
		};

		const cancel = (event: PointerEvent): void => {
			if (press !== null && event.pointerId === press.id) end(false);
		};

		// Whichever comes first, the pointer's move or the touch's, decides; while it swipes, the
		// touch's moves are cancelled, so that the browser never scrolls or refreshes meanwhile.
		const touch = (event: TouchEvent): void => {
			if (press === null) return;
			const finger = event.touches[0];
			if (event.touches.length > 1 || finger === undefined) {
				end(false);
				return;
			}
			decide(finger.clientX, finger.clientY);
			if (press?.swiping && event.cancelable) event.preventDefault();
		};

		element.addEventListener('pointerdown', down);
		element.addEventListener('pointermove', move);
		element.addEventListener('pointerup', up);
		element.addEventListener('pointercancel', cancel);
		element.addEventListener('touchmove', touch, { passive: false });
		return () => {
			end(false);
			swiped.delete(element);
			element.removeEventListener('pointerdown', down);
			element.removeEventListener('pointermove', move);
			element.removeEventListener('pointerup', up);
			element.removeEventListener('pointercancel', cancel);
			element.removeEventListener('touchmove', touch);
		};
	};
}
