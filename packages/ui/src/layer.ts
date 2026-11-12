// What a layer over the screen, a sheet or a dialog, does with the focus: it takes it as it opens,
// unless something it holds took it first, as a question's safe choice does, and gives it back as
// it closes to what had it before, once what's behind it is within reach again: out of reach while
// the layer shows, it couldn't take the focus.
import { tick } from 'svelte';

/** The layer's element, as far as its focus goes. */
export interface Layer {
	focus(options?: FocusOptions): void;
	contains(other: Node | null): boolean;
	readonly ownerDocument: { readonly activeElement: Element | null };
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
		void settled().then(() => {
			if (onPage(before)) before.focus();
		});
	};
}

/** Whether `element` can take the focus back: something focusable still on the page. */
function onPage(element: unknown): element is { focus(): void } {
	return (
		typeof element === 'object' &&
		element !== null &&
		'focus' in element &&
		typeof element.focus === 'function' &&
		'isConnected' in element &&
		element.isConnected === true
	);
}
