// The presses on an element, from its pointers, a mouse's main button, a finger or a pen alike: a
// tap, or a finger's or a pen's drag from where it went down, held until it's let go. A mouse's
// press that strays is neither, as `dragSteers` says: a mouse clicks. One press at a time: a second
// finger gives it up, and is the browser's, to zoom the page.
//
// While it follows a finger, the touch's moves are cancelled from the first, which the browser
// waits on before it scrolls, so that a drag neither scrolls the page nor pulls it to refresh.
// `touch-action: none` would say so as the finger lands, but would take the browser's pinch zoom
// away with it.
import { dragSteers, isDrag, type PagePoint } from './drag';
import { createTapTracker } from './tap';

export interface PressHandlers {
	/** Whether to follow a press that goes down now: one it doesn't is left to the browser. */
	readonly takes: () => boolean;
	/** A tap, where it was let go. */
	readonly onTap: (at: PagePoint) => void;
	/**
	 * A drag, from where it went down to where it is now: once it strays further than a tap, and on
	 * every move after, wherever it goes, as over what lies over the element, until it ends. Never a
	 * mouse's.
	 */
	readonly onDrag: (from: PagePoint, to: PagePoint) => void;
	/** The drag is over: let go, taken over by the browser, given up for a second finger, or cancelled. */
	readonly onDragEnd: () => void;
}

export interface Presses {
	/** Gives up the press under way, as when the page loses the focus: it's no tap, and a drag ends. */
	cancel(): void;
	/** Stops listening, and gives up the press under way. */
	dispose(): void;
}

// A press followed, from where it went down.
interface Press {
	readonly id: number;
	readonly from: PagePoint;
	/** Whether it's a drag once it strays: a mouse's isn't. */
	readonly steers: boolean;
	dragging: boolean;
}

/** Follows the presses on `element`, as `handlers` says. */
export function watchPresses(element: HTMLElement, handlers: PressHandlers): Presses {
	const taps = createTapTracker();
	let press: Press | null = null;

	const end = (): void => {
		const ended = press;
		press = null;
		taps.cancel();
		if (ended?.dragging) handlers.onDragEnd();
	};

	const onDown = (event: PointerEvent): void => {
		if (press !== null) end();
		// One at a time: a second finger is a pinch, and a mouse's other buttons aren't a press.
		if (!event.isPrimary || event.button !== 0 || !handlers.takes()) return;
		press = {
			id: event.pointerId,
			from: { x: event.clientX, y: event.clientY },
			steers: dragSteers(event.pointerType),
			dragging: false,
		};
		taps.down(event.pointerId, event.clientX, event.clientY, event.timeStamp);
		// Followed wherever it goes, as over the page's bar, and let go here: a mouse's too, as a
		// finger's always is. A press given up stays here, unheeded, until it's let go.
		element.setPointerCapture(event.pointerId);
	};
	const onMove = (event: PointerEvent): void => {
		if (press === null || event.pointerId !== press.id) return;
		// A mouse let go where its release went untold: the press is over, rather than drag on.
		if (event.pointerType === 'mouse' && (event.buttons & 1) === 0) {
			end();
			return;
		}
		const to = { x: event.clientX, y: event.clientY };
		taps.move(event.pointerId, to.x, to.y);
		if (!press.steers || (!press.dragging && !isDrag(press.from, to))) return;
		press.dragging = true;
		handlers.onDrag(press.from, to);
	};
	const onUp = (event: PointerEvent): void => {
		if (press === null || event.pointerId !== press.id) return;
		const tap = taps.up(event.pointerId, event.clientX, event.clientY, event.timeStamp);
		end();
		if (tap) handlers.onTap({ x: event.clientX, y: event.clientY });
	};
	const onCancel = (event: PointerEvent): void => {
		if (press !== null && event.pointerId === press.id) end();
	};
	const onTouchMove = (event: TouchEvent): void => {
		if (press === null) return;
		if (event.touches.length > 1) {
			end();
			return;
		}
		if (event.cancelable) event.preventDefault();
	};

	element.addEventListener('pointerdown', onDown);
	element.addEventListener('pointermove', onMove);
	element.addEventListener('pointerup', onUp);
	element.addEventListener('pointercancel', onCancel);
	element.addEventListener('touchmove', onTouchMove, { passive: false });
	return {
		cancel: end,
		dispose() {
			end();
			element.removeEventListener('pointerdown', onDown);
			element.removeEventListener('pointermove', onMove);
			element.removeEventListener('pointerup', onUp);
			element.removeEventListener('pointercancel', onCancel);
			element.removeEventListener('touchmove', onTouchMove);
		},
	};
}
