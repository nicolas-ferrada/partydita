// The presses on an element, from its pointers: a finger's or a pen's tap, or its drag from where it
// went down, held until it's let go; and a mouse's press, which acts as it goes down and is
// followed while it's held, as `dragSteers` tells them apart. One press at a time: a second finger
// gives it up, and is the browser's, to zoom the page.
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
	/** A finger's or a pen's tap, where it was let go. Never a mouse's. */
	readonly onTap: (at: PagePoint) => void;
	/**
	 * A finger's or a pen's drag, from where it went down to where it is now: once it strays further
	 * than a tap, and on every move after, wherever it goes, as over what lies over the element,
	 * until it ends. Never a mouse's.
	 */
	readonly onDrag: (from: PagePoint, to: PagePoint) => void;
	/** The drag is over: let go, taken over by the browser, given up for a second finger, or cancelled. */
	readonly onDragEnd: () => void;
	/**
	 * A mouse's press, by its main button or its other one, where it went down, as it goes down:
	 * whether to follow it while it's held.
	 */
	readonly onPress: (at: PagePoint) => boolean;
	/** Where a mouse's press followed is now, on every move while it's held, wherever it goes. */
	readonly onHold: (at: PagePoint) => void;
	/** The mouse's press followed is over: let go, found let go, cancelled, or given up for another. */
	readonly onHoldEnd: () => void;
}

export interface Presses {
	/** Gives up the press under way, as when the page loses the focus: it's no tap, and a drag ends. */
	cancel(): void;
	/** Stops listening, and gives up the press under way. */
	dispose(): void;
}

/**
 * The mouse's buttons that press, as a pointer event's `buttons` holds them: the main one and the
 * other one, as click-to-move games take both. The middle one is the browser's, to scroll.
 */
const MOUSE_PRESSES = 1 | 2;

// A press followed, from where it went down: a finger's or a pen's, which taps or drags, or a
// mouse's, followed while it's held.
type Press =
	| { readonly id: number; readonly mouse: false; readonly from: PagePoint; dragging: boolean }
	| { readonly id: number; readonly mouse: true };

/** Follows the presses on `element`, as `handlers` says. */
export function watchPresses(element: HTMLElement, handlers: PressHandlers): Presses {
	const taps = createTapTracker();
	let press: Press | null = null;
	// The pointer that last went down here, which the page's menu that follows comes from.
	let lastPointer = '';

	const end = (): void => {
		const ended = press;
		press = null;
		taps.cancel();
		if (ended === null) return;
		if (ended.mouse) handlers.onHoldEnd();
		else if (ended.dragging) handlers.onDragEnd();
	};

	const onDown = (event: PointerEvent): void => {
		if (press !== null) end();
		lastPointer = event.pointerType;
		const steers = dragSteers(event.pointerType);
		// One at a time: a second finger is a pinch. A finger and a pen press with their tip, and a
		// pen's barrel button isn't a press.
		const presses = event.button === 0 || (!steers && event.button === 2);
		if (!event.isPrimary || !presses || !handlers.takes()) return;
		// Followed wherever it goes, as over the page's bar, and let go here: a mouse's too, as a
		// finger's always is. A press given up stays here, unheeded, until it's let go.
		element.setPointerCapture(event.pointerId);
		const at = { x: event.clientX, y: event.clientY };
		if (!steers) {
			// A mouse acts as it goes down, wherever it goes and however long it's held after, so
			// that a click made while the mouse moves counts.
			if (handlers.onPress(at)) press = { id: event.pointerId, mouse: true };
			return;
		}
		press = { id: event.pointerId, mouse: false, from: at, dragging: false };
		taps.down(event.pointerId, event.clientX, event.clientY, event.timeStamp);
	};
	const onMove = (event: PointerEvent): void => {
		if (press === null || event.pointerId !== press.id) return;
		const to = { x: event.clientX, y: event.clientY };
		if (press.mouse) {
			// A mouse let go where its release went untold: the press is over, rather than walk on.
			if ((event.buttons & MOUSE_PRESSES) === 0) end();
			else handlers.onHold(to);
			return;
		}
		taps.move(event.pointerId, to.x, to.y);
		if (!press.dragging && !isDrag(press.from, to)) return;
		press.dragging = true;
		handlers.onDrag(press.from, to);
	};
	const onUp = (event: PointerEvent): void => {
		if (press === null || event.pointerId !== press.id) return;
		const tap =
			!press.mouse && taps.up(event.pointerId, event.clientX, event.clientY, event.timeStamp);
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
	// The mouse's other button walks, so the page's menu doesn't open for it. A finger's long press
	// keeps whatever the browser does with it.
	const onMenu = (event: Event): void => {
		if (!dragSteers(lastPointer)) event.preventDefault();
	};

	element.addEventListener('pointerdown', onDown);
	element.addEventListener('pointermove', onMove);
	element.addEventListener('pointerup', onUp);
	element.addEventListener('pointercancel', onCancel);
	element.addEventListener('touchmove', onTouchMove, { passive: false });
	element.addEventListener('contextmenu', onMenu);
	return {
		cancel: end,
		dispose() {
			end();
			element.removeEventListener('pointerdown', onDown);
			element.removeEventListener('pointermove', onMove);
			element.removeEventListener('pointerup', onUp);
			element.removeEventListener('pointercancel', onCancel);
			element.removeEventListener('touchmove', onTouchMove);
			element.removeEventListener('contextmenu', onMenu);
		},
	};
}
