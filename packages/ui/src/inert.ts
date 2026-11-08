// Keeps a part of the screen out of reach while something covers it, as the inert attribute does:
// out of the Tab order, a gamepad's reach and screen readers. A browser without inert, such as
// Safari before 15.5, leaves it all in reach, so there the part is hidden from screen readers by
// hand, and its controls leave the Tab order, those that show while it's covered too, until nothing
// covers it. A pointer can't reach it either way, since what covers it lies on top, and every cover
// takes the focus, so none stays behind it.
import type { Attachment } from 'svelte/attachments';
import { CONTROLS } from './gamepad/focus';

// Checked once. Outside a browser, as in the unit tests, there's no HTMLElement to check.
const NATIVE = typeof HTMLElement !== 'undefined' && 'inert' in HTMLElement.prototype;

// The controls taken out of the Tab order: the tabindex each had, and how many covers hold it. A
// cover can lie inside another, and its controls come back only once neither holds them.
const taken = new WeakMap<Element, { readonly tabindex: string | null; holds: number }>();

/**
 * Makes the element inert while `on`, where the browser has inert (`native`), and otherwise does
 * the same by hand while `on` and it's attached.
 */
export function inertWhile(on: boolean, native = NATIVE): Attachment<HTMLElement> {
	return (element) => {
		if (native) {
			element.inert = on;
			return undefined;
		}
		return on ? coverByHand(element) : undefined;
	};
}

/**
 * Hides `element` from screen readers and takes its controls out of the Tab order, until the
 * function it returns.
 */
function coverByHand(element: HTMLElement): () => void {
	const held: Element[] = [];
	const take = (root: Element): void => {
		const inside = Array.from(root.querySelectorAll<HTMLElement>(CONTROLS));
		const controls = root.matches(CONTROLS) ? [root as HTMLElement, ...inside] : inside;
		for (const control of controls) {
			const entry = taken.get(control);
			if (entry) entry.holds += 1;
			// One that's out of the Tab order already, such as a dialog focused only by its script,
			// is left as it is.
			else if (control.tabIndex >= 0) {
				taken.set(control, { tabindex: control.getAttribute('tabindex'), holds: 1 });
				control.setAttribute('tabindex', '-1');
			} else continue;
			held.push(control);
		}
	};

	const hidden = element.getAttribute('aria-hidden');
	element.setAttribute('aria-hidden', 'true');
	take(element);
	const observer = new MutationObserver((records) => {
		for (const record of records) {
			for (const node of Array.from(record.addedNodes)) {
				// Only an element holds controls, not the text and comments around it.
				if (node.nodeType === 1) take(node as Element);
			}
		}
	});
	observer.observe(element, { childList: true, subtree: true });

	return () => {
		observer.disconnect();
		if (hidden === null) element.removeAttribute('aria-hidden');
		else element.setAttribute('aria-hidden', hidden);
		for (const control of held) {
			const entry = taken.get(control);
			if (entry === undefined) continue;
			entry.holds -= 1;
			if (entry.holds > 0) continue;
			taken.delete(control);
			if (entry.tabindex === null) control.removeAttribute('tabindex');
			else control.setAttribute('tabindex', entry.tabindex);
		}
	};
}
