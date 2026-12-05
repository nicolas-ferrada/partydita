// What a layer over the screen, a sheet or a dialog, does with the focus: it takes it as it opens,
// unless something it holds took it first, as a question's safe choice does, and gives it back as
// it closes to what had it before, once what's behind it is within reach again: out of reach while
// the layer shows, it couldn't take the focus. Where what had it no longer shows by then, as a
// control the page's layout leaves out once it turned from a computer's to a phone's, the control
// that shows nearest it takes the focus instead, so that the keyboard and a controller go on from
// there rather than from nowhere.
import { tick } from 'svelte';
import { reachableControls } from './gamepad/focus';

/** The layer's element, as far as its focus goes. */
export interface Layer {
	focus(options?: FocusOptions): void;
	contains(other: Node | null): boolean;
	readonly ownerDocument: {
		readonly activeElement: Element | null;
		readonly body: Element | null;
	};
}

/**
 * What has the focus now, read as a layer's script starts, before anything it holds can take the
 * focus: nothing where there's no page, as when a test draws it to HTML.
 */
export function focusedNow(): Element | null {
	return typeof document === 'undefined' ? null : document.activeElement;
}

/**
 * Takes the focus into `layer` as it opens, on the layer itself, unless something in it has it
 * already, and returns what gives it back to `before`, what had it as the layer opened, once
 * `settled` resolves: after the screen behind is within reach again.
 */
export function holdFocus(
	layer: Layer,
	before: unknown,
	settled: () => Promise<void> = tick,
): () => void {
	if (!layer.contains(layer.ownerDocument.activeElement)) layer.focus({ preventScroll: true });
	return () => {
		void settled().then(() => giveBack(layer, before));
	};
}

// Node.DOCUMENT_POSITION_FOLLOWING, which a test's page, with no DOM, doesn't define.
const FOLLOWING = 4;

/**
 * Gives the focus back to `before` where it shows. Where it doesn't, while nothing else took the
 * focus meanwhile, the control that shows nearest it takes it: in the closest part of the page
 * around it that holds one, the one after it in the page's order, as Tab would go on from it, or
 * else the last one before it.
 */
function giveBack(layer: Layer, before: unknown): void {
	if (!onPage(before)) return;
	if (before.getClientRects().length > 0) {
		before.focus();
		return;
	}
	const { activeElement, body } = layer.ownerDocument;
	if (activeElement !== null && activeElement !== body && !layer.contains(activeElement)) return;
	for (let part = before.parentElement; part !== null; part = part.parentElement) {
		const shown = reachableControls(part).filter((control) => !layer.contains(control));
		const nearest =
			shown.find((control) => before.compareDocumentPosition(control) & FOLLOWING) ??
			shown[shown.length - 1];
		if (nearest) {
			nearest.focus();
			return;
		}
	}
}

/** Whether `element` can take the focus back: something focusable still on the page. */
function onPage(element: unknown): element is HTMLElement {
	return (
		typeof element === 'object' &&
		element !== null &&
		'focus' in element &&
		typeof element.focus === 'function' &&
		'isConnected' in element &&
		element.isConnected === true
	);
}
